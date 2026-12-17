// Regras puras de pertencimento de pedidos e entregas a turnos de caixa (fuso fixo São Paulo, UTC-3).
// Garante que nenhum pedido nem entrega de motoboy seja contabilizado em dois turnos diferentes.

const SP_OFFSET_SUFFIX = "-03:00";

export type ShiftOrderTimestamps = {
  status: string;
  created_at: string;
  completed_at?: string | null;
};

export type DispatchHistoryRow = {
  order_id: string;
  created_at: string;
};

/**
 * Intervalo de turno:
 * - Turno fechado: semiaberto [from, until) (evita duplicidade quando um turno fecha exatamente quando outro abre).
 * - Turno aberto: fechado [from, until].
 */
export function isInShiftWindow(
  iso: string | null | undefined,
  from: string,
  until: string,
  closed: boolean,
): boolean {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  const a = new Date(from).getTime();
  const b = new Date(until).getTime();
  if (!Number.isFinite(t) || !Number.isFinite(a) || !Number.isFinite(b)) return false;
  if (closed) {
    if (a === b) return t === a;
    return t >= a && t < b;
  }
  return t >= a && t <= b;
}

/**
 * Timestamp único de pertencimento financeiro do pedido ao turno:
 * - Sempre `created_at` (data/hora em que o pedido foi feito).
 * Evita que finalizar em massa pedidos de dias anteriores na abertura do turno seguinte
 * contamine o faturamento, a lista de pedidos ou o dinheiro esperado do novo turno.
 * Mantém Caixa, Histórico, Relatórios e Finalizados 100% alinhados.
 */
export function orderShiftTimestamp(order: ShiftOrderTimestamps): string {
  return order.created_at;
}

/**
 * Timestamp único de pertencimento da entrega ao entregador no turno:
 * - Prioriza o primeiro despacho válido ("saiu_entrega") do pedido no histórico completo.
 * - Fallback para `created_at` (nunca `completed_at`, pois pedidos podem ser finalizados dias depois).
 * Evita que um pedido despachado no turno do dia 08 e finalizado no turno do dia 09
 * apareça na conta do entregador nos dois dias.
 */
export function driverDeliveryTimestamp(
  order: ShiftOrderTimestamps,
  firstDispatchedAt: string | null | undefined,
): string {
  return firstDispatchedAt || order.created_at;
}

/**
 * Mapeia cada order_id para o PRIMEIRO timestamp válido de "saiu_entrega".
 * Ignora eventos anômalos gravados após `completed_at` (quando o pedido já estava finalizado)
 * e deduplica registros repetidos gerados por duplo despacho ou re-clique em dias posteriores.
 */
export function firstDispatchByOrder(
  rows: DispatchHistoryRow[],
  completedAtByOrder?: ReadonlyMap<string, string | null | undefined>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const r of rows) {
    if (!r.order_id || !r.created_at) continue;
    const t = new Date(r.created_at).getTime();
    if (!Number.isFinite(t)) continue;
    const completedAt = completedAtByOrder?.get(r.order_id);
    if (completedAt) {
      const completedMs = new Date(completedAt).getTime();
      if (Number.isFinite(completedMs) && t > completedMs) continue;
    }
    const prev = map.get(r.order_id);
    if (!prev || t < new Date(prev).getTime()) {
      map.set(r.order_id, r.created_at);
    }
  }
  return map;
}

/**
 * Converte datas YYYY-MM-DD (ou ISO) para início e fim do dia no fuso fixo de São Paulo (UTC-3).
 * Evita que pedidos feitos entre 21:00 e 23:59 BRT caiam no dia seguinte em servidores UTC.
 */
export function spDayBoundsIso(fromInput: string, toInput: string): { fromISO: string; toISO: string } {
  const ymdRe = /^\d{4}-\d{2}-\d{2}$/;
  const fromISO = ymdRe.test(fromInput.trim())
    ? new Date(`${fromInput.trim()}T00:00:00.000${SP_OFFSET_SUFFIX}`).toISOString()
    : new Date(fromInput).toISOString();
  const toISO = ymdRe.test(toInput.trim())
    ? new Date(`${toInput.trim()}T23:59:59.999${SP_OFFSET_SUFFIX}`).toISOString()
    : (() => {
        const d = new Date(toInput);
        d.setUTCHours(23, 59, 59, 999);
        return d.toISOString();
      })();
  return { fromISO, toISO };
}

export type SessionRange = { opened_at: string; closed_at: string | null };

/**
 * Agrupa pedidos fora de turno em janelas retroativas contíguas que NUNCA
 * sobrepõem nenhum turno existente (mesmo quando há um turno no meio do dia).
 */
export function buildRetroactiveShiftWindows<T extends ShiftOrderTimestamps>(
  orders: T[],
  existingSessions: SessionRange[],
): Array<{ opened_at: string; closed_at: string; orders: T[] }> {
  const ranges = existingSessions
    .map((s) => ({
      start: new Date(s.opened_at).getTime(),
      end: s.closed_at ? new Date(s.closed_at).getTime() : Number.POSITIVE_INFINITY,
      closed: !!s.closed_at,
    }))
    .filter((r) => Number.isFinite(r.start) && (Number.isFinite(r.end) || !r.closed))
    .sort((a, b) => a.start - b.start);

  const isCovered = (t: number) =>
    ranges.some((r) =>
      r.closed ? (r.start === r.end ? t === r.start : t >= r.start && t < r.end) : t >= r.start && t <= r.end,
    );

  const uncovered = orders
    .map((order) => ({ order, ts: new Date(orderShiftTimestamp(order)).getTime() }))
    .filter((x) => Number.isFinite(x.ts) && !isCovered(x.ts))
    .sort((a, b) => a.ts - b.ts);

  if (!uncovered.length) return [];

  const groups: Array<typeof uncovered> = [];
  for (const item of uncovered) {
    const cur = groups[groups.length - 1];
    if (!cur) {
      groups.push([item]);
      continue;
    }
    const prevTs = cur[cur.length - 1].ts;
    const hasSessionBetween = ranges.some((r) => r.start > prevTs && r.start < item.ts);
    if (hasSessionBetween) {
      groups.push([item]);
    } else {
      cur.push(item);
    }
  }

  return groups.map((group) => {
    const firstTs = group[0].ts;
    const lastTs = group[group.length - 1].ts;
    let openedMs = firstTs - 60_000;
    let closedMs = lastTs + 60_000;
    for (const r of ranges) {
      if (r.end <= firstTs && r.end > openedMs) openedMs = r.end;
      if (r.start > lastTs && r.start < closedMs) closedMs = r.start;
    }
    if (openedMs > firstTs) openedMs = firstTs;
    // Turno fechado é semiaberto [opened, closed), logo closed precisa ser estritamente > lastTs
    if (closedMs <= lastTs) closedMs = lastTs + 1;
    return {
      opened_at: new Date(openedMs).toISOString(),
      closed_at: new Date(closedMs).toISOString(),
      orders: group.map((g) => g.order),
    };
  });
}
