import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { tryResolveEffectiveTenantId } from "@/lib/active-tenant.server";
import { isCashLabel, changeDue } from "@/lib/cash-change";
import { summarizeByMethod } from "@/lib/cash-grouping";
import {
  buildRetroactiveShiftWindows,
  driverDeliveryTimestamp,
  firstDispatchByOrder,
  isInShiftWindow,
  orderShiftTimestamp,
} from "@/lib/cash-session-rules";

type Ctx = { supabase: Parameters<typeof tryResolveEffectiveTenantId>[0]; userId: string };

async function tenantOf(ctx: Ctx) {
  const r = await tryResolveEffectiveTenantId(ctx.supabase, ctx.userId);
  if (!r?.tenantId) throw new Error("Acesso negado: nenhuma loja selecionada.");
  const { requireProPlan } = await import("@/lib/plan-server");
  await requireProPlan(r.tenantId);
  return r.tenantId;
}

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export type CashDriverDelivery = {
  id: string; number: number; neighborhood: string | null; fee: number; payment_label: string; is_cash: boolean;
  total: number; paid_with: number | null;
};

export type CashDriverSummary = {
  driver_id: string | null;
  driver_name: string;
  orders: number;
  to_collect: number;
  change_out: number;
  must_return: number;
  settled_at: string | null;
  deliveries: CashDriverDelivery[];
  fees_total: number;
  fees_paid_at: string | null;
  fees_paid_method: string | null;
  driver_phone: string | null;
};

async function computeSession(tenantId: string, session: { id: string; opened_at: string; closed_at: string | null; opening_float: number }) {
  const sb = await admin();
  const isClosed = !!session.closed_at;
  const until = session.closed_at ?? new Date().toISOString();
  const from = session.opened_at;
  const inWin = (t: string | null | undefined) => isInShiftWindow(t, from, until, isClosed);
  const cols = "id, number, status, payment_status, total, change_for, no_change, payment_label, driver_id, driver_name, mode, customer_name, created_at, completed_at, delivery_fee, delivery_fee_full, delivery_neighborhood_snapshot, address";
  const { data: dispatched } = await sb.from("order_status_history").select("order_id, created_at, orders!inner(tenant_id)")
    .eq("new_status", "saiu_entrega").eq("orders.tenant_id", tenantId).gte("created_at", from).lte("created_at", until);
  const dispatchedIds = [...new Set((dispatched ?? []).map((h) => h.order_id as string))];
  const [{ data: baseOrders }, { data: extraOrders }, { data: moves }, { data: settlements }] = await Promise.all([
    sb.from("orders").select(cols).eq("tenant_id", tenantId)
      .gte("created_at", from).lte("created_at", until)
      .order("created_at", { ascending: true }),
    dispatchedIds.length
      ? sb.from("orders").select(cols).eq("tenant_id", tenantId).in("id", dispatchedIds)
      : Promise.resolve({ data: [] as never[] }),
    sb.from("cash_movements").select("*").eq("session_id", session.id).order("created_at", { ascending: true }),
    sb.from("cash_driver_settlements").select("*").eq("session_id", session.id),
  ]);
  const seen = new Set<string>();
  const candidateOrders = [...(baseOrders ?? []), ...((extraOrders ?? []) as typeof baseOrders & object)].filter((o) => {
    if (!o || seen.has(o.id)) return false; seen.add(o.id); return true;
  });

  // Busca o histórico COMPLETO de "saiu_entrega" dos pedidos candidatos de entrega para determinar
  // o único turno dono de cada entrega (evita duplicação quando criado/despachado num dia e finalizado noutro).
  const candidateDeliveryOrders = candidateOrders.filter((o) => o.mode === "entrega" && o.driver_id);
  const candidateDeliveryIds = candidateDeliveryOrders.map((o) => o.id as string);
  const completedAtByOrder = new Map<string, string | null>(
    candidateDeliveryOrders.map((o) => [o.id as string, (o.completed_at as string | null) ?? null]),
  );
  const { data: allDispatchRows } = candidateDeliveryIds.length
    ? await sb
        .from("order_status_history")
        .select("order_id, created_at")
        .eq("new_status", "saiu_entrega")
        .in("order_id", candidateDeliveryIds)
    : { data: [] as { order_id: string; created_at: string }[] };
  const firstDispatchMap = firstDispatchByOrder(
    (allDispatchRows ?? []).map((r) => ({ order_id: String(r.order_id), created_at: String(r.created_at) })),
    completedAtByOrder,
  );

  // Pedidos que pertencem exclusivamente a ESTE turno (timestamp canônico único: created_at).
  const orders = candidateOrders.filter((o) => inWin(orderShiftTimestamp(o)));

  const isNonBillable = (o: { status?: string | null; payment_status?: string | null }) =>
    o.status === "cancelado" || o.payment_status === "rejected";
  const cashOrders = orders.filter((o) => isCashLabel(o.payment_label) && !isNonBillable(o));
  // Venda em dinheiro finalizada dentro dos pedidos pertencentes a este turno.
  const finished = cashOrders.filter((o) => o.status === "finalizado");
  const pending = cashOrders.filter((o) => o.status !== "finalizado");
  const cashSales = r2(finished.reduce((s, o) => s + Number(o.total), 0));
  const withdrawals = r2((moves ?? []).reduce((s, m) => s + Number(m.amount), 0));
  const expected = r2(Number(session.opening_float) + cashSales - withdrawals);

  const byDriver = new Map<string, CashDriverSummary>();
  const ensure = (id: string, name: string | null) => {
    let cur = byDriver.get(id);
    if (!cur) {
      cur = {
        driver_id: id, driver_name: name || "Entregador", orders: 0,
        to_collect: 0, change_out: 0, must_return: 0, settled_at: null,
        deliveries: [], fees_total: 0, fees_paid_at: null, fees_paid_method: null, driver_phone: null,
      };
      byDriver.set(id, cur);
    }
    return cur;
  };
  // Cada entrega pertence exclusivamente ao turno do seu primeiro despacho válido (fallback: created_at).
  const driverOrders = candidateOrders.filter(
    (o) =>
      o.mode === "entrega" &&
      o.driver_id &&
      !isNonBillable(o) &&
      inWin(driverDeliveryTimestamp(o, firstDispatchMap.get(o.id as string))),
  );
  for (const o of driverOrders) {
    const cur = ensure(o.driver_id as string, o.driver_name);
    const isCash = isCashLabel(o.payment_label);
    const addr = (o.address ?? null) as { neighborhood?: string } | null;
    cur.deliveries.push({
      id: o.id, number: o.number, fee: Number(o.delivery_fee_full ?? o.delivery_fee ?? 0), payment_label: o.payment_label, is_cash: isCash,
      total: Number(o.total),
      paid_with: isCash ? (o.no_change ? Number(o.total) : Number(o.change_for ?? o.total)) : null,
      neighborhood: o.delivery_neighborhood_snapshot || addr?.neighborhood || null,
    });
    cur.fees_total = r2(cur.fees_total + Number(o.delivery_fee_full ?? o.delivery_fee ?? 0));
    if (!isCash) continue;
    const paid = o.no_change ? Number(o.total) : Number(o.change_for ?? o.total);
    cur.orders += 1;
    cur.to_collect = r2(cur.to_collect + Number(o.total));
    cur.change_out = r2(cur.change_out + changeDue(Number(o.total), o.change_for));
    cur.must_return = r2(cur.must_return + Math.max(paid, Number(o.total)));
  }
  if (byDriver.size) {
    const { data: drs } = await sb.from("drivers").select("id, phone").in("id", [...byDriver.keys()]);
    for (const r of drs ?? []) { const d = byDriver.get(r.id); if (d) d.driver_phone = r.phone ?? null; }
  }
  for (const s of settlements ?? []) {
    const d = s.driver_id ? byDriver.get(s.driver_id) : null;
    if (!d) continue;
    if (s.kind === "delivery_fees") { d.fees_paid_at = s.settled_at; d.fees_paid_method = s.payment_method; }
    else d.settled_at = s.settled_at;
  }
  return {
    cashSales, withdrawals, expected,
    finishedCount: finished.length,
    pending: pending.map((o) => ({ id: o.id, number: o.number, total: Number(o.total), status: o.status })),
    movements: moves ?? [],
    drivers: [...byDriver.values()],
    orders: orders.map((o) => ({
      id: o.id as string, number: o.number as number, status: o.status as string,
      payment_status: ((o as { payment_status?: string | null }).payment_status ?? "manual") as string,
      total: Number(o.total), change_for: o.change_for == null ? null : Number(o.change_for),
      no_change: !!o.no_change, payment_label: (o.payment_label ?? "—") as string,
      mode: o.mode as string, customer_name: (o.customer_name ?? null) as string | null,
      created_at: o.created_at as string,
      completed_at: (o.completed_at ?? null) as string | null,
    })),
  };
}

export const getCashShiftStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const r = await tryResolveEffectiveTenantId((context as Ctx).supabase, context.userId);
    if (!r?.tenantId) return { enabled: false, open: false, opened_at: null as string | null };
    try {
      const { requireProPlan } = await import("@/lib/plan-server");
      await requireProPlan(r.tenantId);
    } catch {
      return { enabled: false, open: false, opened_at: null as string | null };
    }
    const sb = await admin();
    const { data } = await sb.from("cash_sessions").select("opened_at")
      .eq("tenant_id", r.tenantId).eq("status", "open").maybeSingle();
    return { enabled: true, open: !!data, opened_at: (data?.opened_at as string | undefined) ?? null };
  });

export const payDriverFees = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ driver_id: z.string().uuid(), method: z.enum(["cash", "pix"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sb = await admin();
    const { data: open } = await sb.from("cash_sessions").select("*")
      .eq("tenant_id", tenantId).eq("status", "open").maybeSingle();
    if (!open) throw new Error("Nenhum turno aberto.");
    const calc = await computeSession(tenantId, open);
    const d = calc.drivers.find((x) => x.driver_id === data.driver_id);
    if (!d || d.fees_total <= 0) throw new Error("Nenhuma taxa a pagar para este entregador.");
    if (d.fees_paid_at) throw new Error("Taxas já pagas neste turno.");
    let movementId: string | null = null;
    if (data.method === "cash") {
      const { data: mv, error } = await sb.from("cash_movements").insert({
        session_id: open.id, tenant_id: tenantId, kind: "sangria", amount: d.fees_total,
        reason: `Taxas de entrega — ${d.driver_name}`, created_by: context.userId,
      }).select("id").single();
      if (error) throw new Error(error.message);
      movementId = mv.id;
    }
    const { error } = await sb.from("cash_driver_settlements").insert({
      session_id: open.id, tenant_id: tenantId, driver_id: data.driver_id, driver_name: d.driver_name,
      amount: d.fees_total, settled_by: context.userId, kind: "delivery_fees",
      payment_method: data.method, movement_id: movementId,
    });
    if (error) {
      if (movementId) await sb.from("cash_movements").delete().eq("id", movementId);
      throw new Error(error.message);
    }
    return { ok: true, amount: d.fees_total };
  });

export const undoDriverFees = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ driver_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sessionId = await openSessionId(tenantId);
    const sb = await admin();
    const { data: s } = await sb.from("cash_driver_settlements").select("id, movement_id")
      .eq("session_id", sessionId).eq("driver_id", data.driver_id).eq("kind", "delivery_fees").maybeSingle();
    if (!s) return { ok: true };
    await sb.from("cash_driver_settlements").delete().eq("id", s.id);
    if (s.movement_id) await sb.from("cash_movements").delete().eq("id", s.movement_id).eq("session_id", sessionId);
    return { ok: true };
  });

export const getCashOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sb = await admin();
    const { data: open } = await sb.from("cash_sessions").select("*")
      .eq("tenant_id", tenantId).eq("status", "open").maybeSingle();
    const { data: history } = await sb.from("cash_sessions")
      .select("id, opened_at, closed_at, opening_float, counted_amount, expected_amount, difference, opened_by_name")
      .eq("tenant_id", tenantId).eq("status", "closed").order("closed_at", { ascending: false }).limit(200);
    const hist = history ?? [];
    let historyOut = hist.map((h) => ({ ...h, total_all: 0 }));
    if (hist.length) {
      const minFrom = hist.reduce((m, h) => (h.opened_at < m ? h.opened_at : m), hist[0].opened_at);
      const maxTo = hist.reduce((m, h) => ((h.closed_at ?? "") > m ? (h.closed_at as string) : m), "");
      const all: { status: string; created_at: string; completed_at: string | null; total: number | null }[] = [];
      for (let page = 0; page < 10; page++) {
        const { data: rows } = await sb.from("orders").select("status, created_at, completed_at, total").eq("tenant_id", tenantId)
          .neq("status", "cancelado").neq("payment_status", "rejected")
          .gte("created_at", minFrom).lte("created_at", maxTo)
          .order("created_at").range(page * 1000, page * 1000 + 999);
        all.push(...((rows ?? []) as typeof all));
        if (!rows || rows.length < 1000) break;
      }
      historyOut = hist.map((h) => ({
        ...h,
        total_all: r2(
          all
            .filter((o) =>
              h.closed_at
                ? isInShiftWindow(orderShiftTimestamp(o), h.opened_at, h.closed_at, true)
                : false,
            )
            .reduce((acc, o) => acc + Number(o.total ?? 0), 0),
        ),
      }));
    }
    if (!open) return { open: null, history: historyOut };
    const calc = await computeSession(tenantId, open);
    // Blind close: never expose expected value while the session is open.
    return {
      open: {
        id: open.id, opened_at: open.opened_at, opening_float: Number(open.opening_float),
        opened_by_name: open.opened_by_name,
        movements: calc.movements, drivers: calc.drivers, pending: calc.pending,
        finishedCount: calc.finishedCount,
      },
      history: historyOut,
    };
  });

export type OpenReportOrder = {
  id: string; number: number; status: string; payment_status: string; total: number | null; change_for: number | null; no_change: boolean;
  payment_label: string; is_cash: boolean; mode: string; customer_name: string | null; created_at: string; completed_at: string | null;
};

// Relatório do turno aberto. Valores em dinheiro/esperado só vão ao dono/admin (fechamento cego).
export const getOpenCashReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const { supabase, userId } = context as unknown as { supabase: { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown }> }; userId: string };
    const [{ data: roleOk }, { data: platformOk }] = await Promise.all([
      supabase.rpc("has_tenant_role", { _user_id: userId, _tenant_id: tenantId, _roles: ["owner", "admin"] }),
      supabase.rpc("has_role", { _user_id: userId, _role: "platform_admin" }),
    ]);
    const canSeeCash = !!roleOk || !!platformOk;
    const sb = await admin();
    const { data: session } = await sb.from("cash_sessions").select("*")
      .eq("tenant_id", tenantId).eq("status", "open").maybeSingle();
    if (!session) throw new Error("Nenhum turno aberto.");
    const calc = await computeSession(tenantId, session);

    const live = calc.orders.filter((o) => o.status !== "cancelado" && o.payment_status !== "rejected");
    const cancelled = calc.orders.filter((o) => o.status === "cancelado");
    const rejected = calc.orders.filter((o) => o.status !== "cancelado" && o.payment_status === "rejected");
    const pendingCount = live.filter((o) => o.status !== "finalizado").length;
    const groups = new Map<string, { label: string; is_cash: boolean; count: number; total: number }>();
    for (const o of live) {
      const key = (o.payment_label || "—").trim();
      const cur = groups.get(key) ?? { label: key, is_cash: isCashLabel(key), count: 0, total: 0 };
      cur.count += 1; cur.total = r2(cur.total + o.total);
      groups.set(key, cur);
    }
    const payments = [...groups.values()]
      .sort((a, b) => b.total - a.total)
      .map((g) => ({ label: g.label, is_cash: g.is_cash, count: g.count, total: g.is_cash && !canSeeCash ? null : g.total }));
    const nonCashSold = r2(live.filter((o) => !isCashLabel(o.payment_label)).reduce((s, o) => s + o.total, 0));
    const totalSold = r2(live.reduce((s, o) => s + o.total, 0));
    const orders: OpenReportOrder[] = [...calc.orders]
      .sort((a, b) => ((a.completed_at ?? a.created_at) < (b.completed_at ?? b.created_at) ? 1 : -1))
      .map((o) => {
        const isCash = isCashLabel(o.payment_label);
        return {
          id: o.id, number: o.number, status: o.status, payment_status: o.payment_status, mode: o.mode, customer_name: o.customer_name,
          created_at: o.created_at, completed_at: o.completed_at, payment_label: o.payment_label, is_cash: isCash,
          total: isCash && !canSeeCash ? null : o.total,
          change_for: isCash && !canSeeCash ? null : o.change_for,
          no_change: isCash && !canSeeCash ? false : o.no_change,
        };
      });
    return {
      can_see_cash: canSeeCash,
      opened_at: session.opened_at as string,
      opened_by_name: (session.opened_by_name ?? null) as string | null,
      opening_float: Number(session.opening_float),
      orders_count: live.length,
      pending_count: pendingCount,
      cancelled_count: cancelled.length,
      cancelled_total: canSeeCash ? r2(cancelled.reduce((s, o) => s + o.total, 0)) : null,
      rejected_count: rejected.length,
      rejected_total: canSeeCash ? r2(rejected.reduce((s, o) => s + o.total, 0)) : null,
      total_sold: canSeeCash ? totalSold : null,
      non_cash_sold: nonCashSold,
      cash_sales: canSeeCash ? calc.cashSales : null,
      expected: canSeeCash ? calc.expected : null,
      withdrawals: calc.withdrawals,
      withdrawals_count: calc.movements.length,
      movements: calc.movements.map((m) => ({ id: m.id as string, amount: Number(m.amount), reason: (m.reason ?? null) as string | null, created_at: m.created_at as string })),
      payments,
      orders,
    };
  });

export const getClosedCashSessionDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ session_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sb = await admin();
    const { data: session, error } = await sb.from("cash_sessions").select("*")
      .eq("id", data.session_id).eq("tenant_id", tenantId).eq("status", "closed").maybeSingle();
    if (error) throw new Error(error.message);
    if (!session || !session.closed_at) throw new Error("Turno fechado não encontrado.");

    const calc = await computeSession(tenantId, session);
    let closedByName: string | null = null;
    if (session.closed_by) {
      const { data: profile } = await sb.from("profiles").select("full_name, email")
        .eq("id", session.closed_by).maybeSingle();
      closedByName = profile?.full_name || profile?.email || null;
    }

    return {
      id: session.id,
      opened_at: session.opened_at,
      closed_at: session.closed_at,
      opened_by_name: session.opened_by_name,
      closed_by_name: closedByName,
      opening_float: Number(session.opening_float),
      cash_sales: Number(session.cash_sales ?? 0),
      withdrawals: Number(session.withdrawals_total ?? 0),
      expected: Number(session.expected_amount ?? 0),
      counted: Number(session.counted_amount ?? 0),
      difference: Number(session.difference ?? 0),
      movements: calc.movements.map((movement) => ({
        id: movement.id,
        amount: Number(movement.amount),
        reason: movement.reason,
        created_at: movement.created_at,
      })),
      drivers: calc.drivers,
      payments: summarizeByMethod(calc.orders),
      rejected_count: calc.orders.filter((o) => o.status !== "cancelado" && o.payment_status === "rejected").length,
      cancelled_count: calc.orders.filter((o) => o.status === "cancelado").length,
      orders: [...calc.orders]
        .sort((a, b) => ((a.completed_at ?? a.created_at) < (b.completed_at ?? b.created_at) ? 1 : -1))
        .map((o) => ({
          id: o.id,
          number: o.number,
          status: o.status,
          payment_status: o.payment_status,
          mode: o.mode,
          customer_name: o.customer_name,
          created_at: o.created_at,
          completed_at: o.completed_at,
          payment_label: o.payment_label,
          is_cash: isCashLabel(o.payment_label),
          total: o.total,
          change_for: o.change_for,
          no_change: o.no_change,
        })),
    };
  });

export const openCashSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ opening_float: z.number().min(0).max(100000) }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sb = await admin();
    const { data: prof } = await sb.from("profiles").select("full_name, email").eq("id", context.userId).maybeSingle();
    const { error } = await sb.from("cash_sessions").insert({
      tenant_id: tenantId, opened_by: context.userId,
      opened_by_name: prof?.full_name || prof?.email || null,
      opening_float: data.opening_float,
    });
    if (error) throw new Error(error.code === "23505" ? "Já existe um turno aberto." : error.message);
    return { ok: true };
  });

const SP_OFFSET_MS = 3 * 60 * 60 * 1000; // São Paulo fixo (UTC-3)
const spDay = (iso: string) => new Date(new Date(iso).getTime() - SP_OFFSET_MS).toISOString().slice(0, 10);

async function requireOwnerOrAdmin(context: unknown, tenantId: string) {
  const { supabase, userId } = context as { supabase: { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown }> }; userId: string };
  const [{ data: roleOk }, { data: platformOk }] = await Promise.all([
    supabase.rpc("has_tenant_role", { _user_id: userId, _tenant_id: tenantId, _roles: ["owner", "admin"] }),
    supabase.rpc("has_role", { _user_id: userId, _role: "platform_admin" }),
  ]);
  if (!roleOk && !platformOk) throw new Error("Somente o dono ou administrador pode fazer isso.");
}

/** Dias (últimos 30) com pedidos feitos fora de qualquer turno de caixa. */
export const getOffShiftDays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sb = await admin();
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const [{ data: orders }, { data: sessions }, { data: dismissed }] = await Promise.all([
      sb.from("orders").select("status, created_at, completed_at, total").eq("tenant_id", tenantId).neq("status", "cancelado").neq("payment_status", "rejected").gte("created_at", since).limit(5000),
      sb.from("cash_sessions").select("opened_at, closed_at").eq("tenant_id", tenantId).gte("opened_at", new Date(Date.now() - 45 * 86400000).toISOString()),
      sb.from("cash_offshift_dismissals").select("day").eq("tenant_id", tenantId),
    ]);
    const skip = new Set((dismissed ?? []).map((d) => String(d.day)));
    const sessionList = (sessions ?? []).map((s) => ({
      opened_at: s.opened_at as string,
      closed_at: (s.closed_at as string | null) ?? null,
    }));
    const days = new Map<string, { day: string; orders: number; total: number; first: string; last: string }>();
    for (const o of orders ?? []) {
      const ts = orderShiftTimestamp({
        status: o.status as string,
        created_at: o.created_at as string,
        completed_at: (o.completed_at as string | null) ?? null,
      });
      if (
        sessionList.some((s) =>
          isInShiftWindow(ts, s.opened_at, s.closed_at ?? new Date().toISOString(), !!s.closed_at),
        )
      ) {
        continue;
      }
      const d = spDay(ts);
      if (skip.has(d)) continue;
      const cur = days.get(d) ?? { day: d, orders: 0, total: 0, first: ts, last: ts };
      cur.orders += 1; cur.total = r2(cur.total + Number(o.total ?? 0));
      if (ts < cur.first) cur.first = ts;
      if (ts > cur.last) cur.last = ts;
      days.set(d, cur);
    }
    return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
  });

/** Dispensa dias do aviso de pedidos fora de turno (não altera pedidos). */
export const dismissOffShiftDays = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ days: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1).max(60) }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    await requireOwnerOrAdmin(context, tenantId);
    const sb = await admin();
    const { error } = await sb.from("cash_offshift_dismissals").upsert(
      data.days.map((day) => ({ tenant_id: tenantId, day, dismissed_by: (context as Ctx).userId })),
      { onConflict: "tenant_id,day", ignoreDuplicates: true },
    );
    if (error) throw new Error(error.message);
    return { ok: true, count: data.days.length };
  });

/** Cria turno retroativo já fechado cobrindo os pedidos fora de turno de um dia. */
export const createRetroactiveSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    await requireOwnerOrAdmin(context, tenantId);
    const sb = await admin();
    const dayStart = new Date(`${data.day}T00:00:00Z`).getTime() + SP_OFFSET_MS;
    const windowFromIso = new Date(dayStart).toISOString();
    const windowToIso = new Date(dayStart + 30 * 3600000).toISOString();
    const { data: orders } = await sb.from("orders").select("status, created_at, completed_at, total, payment_label")
      .eq("tenant_id", tenantId).neq("status", "cancelado").neq("payment_status", "rejected")
      .gte("created_at", windowFromIso).lt("created_at", windowToIso)
      .order("created_at");
    const { data: sessions } = await sb.from("cash_sessions").select("opened_at, closed_at").eq("tenant_id", tenantId)
      .lte("opened_at", windowToIso);
    const sessionList = (sessions ?? []).map((s) => ({
      opened_at: s.opened_at as string,
      closed_at: (s.closed_at as string | null) ?? null,
    }));
    const dayOrders = (orders ?? [])
      .map((o) => ({
        status: o.status as string,
        created_at: o.created_at as string,
        completed_at: (o.completed_at as string | null) ?? null,
        total: Number(o.total ?? 0),
        payment_label: (o.payment_label as string) ?? "",
      }))
      .filter((o) => spDay(orderShiftTimestamp(o)) === data.day);
    const windows = buildRetroactiveShiftWindows(dayOrders, sessionList);
    if (!windows.length) throw new Error("Não há pedidos fora de turno nesse dia.");
    const rowsToInsert = windows.map((w) => {
      const cash = r2(w.orders.filter((o) => isCashLabel(o.payment_label)).reduce((s, o) => s + o.total, 0));
      return {
        tenant_id: tenantId, opened_by: context.userId, opened_by_name: "Turno retroativo",
        opening_float: 0, opened_at: w.opened_at, closed_at: w.closed_at, closed_by: context.userId, status: "closed",
        cash_sales: cash, withdrawals_total: 0, expected_amount: cash, counted_amount: cash, difference: 0,
      };
    });
    const { error } = await sb.from("cash_sessions").insert(rowsToInsert);
    if (error) throw new Error(error.message);
    return { ok: true, orders: windows.reduce((s, w) => s + w.orders.length, 0) };
  });

async function openSessionId(tenantId: string) {
  const sb = await admin();
  const { data } = await sb.from("cash_sessions").select("id").eq("tenant_id", tenantId).eq("status", "open").maybeSingle();
  if (!data) throw new Error("Nenhum turno aberto.");
  return data.id as string;
}

export const addCashWithdrawal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ amount: z.number().positive().max(100000), reason: z.string().max(200).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sessionId = await openSessionId(tenantId);
    const sb = await admin();
    const { error } = await sb.from("cash_movements").insert({
      session_id: sessionId, tenant_id: tenantId, kind: "sangria",
      amount: data.amount, reason: data.reason || null, created_by: context.userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCashWithdrawal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sessionId = await openSessionId(tenantId);
    const sb = await admin();
    await sb.from("cash_movements").delete().eq("id", data.id).eq("session_id", sessionId);
    return { ok: true };
  });

export const settleDriver = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ driver_id: z.string().uuid(), driver_name: z.string().max(120), amount: z.number().min(0) }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sessionId = await openSessionId(tenantId);
    const sb = await admin();
    const { error } = await sb.from("cash_driver_settlements").upsert({
      session_id: sessionId, tenant_id: tenantId, driver_id: data.driver_id,
      driver_name: data.driver_name, amount: data.amount, settled_by: context.userId,
      settled_at: new Date().toISOString(), kind: "cash_return",
    }, { onConflict: "session_id,driver_id,kind" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const closeCashSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ counted_amount: z.number().min(0).max(1000000) }).parse(d))
  .handler(async ({ data, context }) => {
    const tenantId = await tenantOf(context as Ctx);
    const sb = await admin();
    const { data: open } = await sb.from("cash_sessions").select("*")
      .eq("tenant_id", tenantId).eq("status", "open").maybeSingle();
    if (!open) throw new Error("Nenhum turno aberto.");
    const closedAt = new Date().toISOString();
    const calc = await computeSession(tenantId, { ...open, closed_at: closedAt });
    const difference = r2(data.counted_amount - calc.expected);
    const { error } = await sb.from("cash_sessions").update({
      status: "closed", closed_at: closedAt, closed_by: context.userId,
      counted_amount: data.counted_amount, expected_amount: calc.expected,
      cash_sales: calc.cashSales, withdrawals_total: calc.withdrawals, difference,
    }).eq("id", open.id);
    if (error) throw new Error(error.message);
    return {
      opening_float: Number(open.opening_float), cash_sales: calc.cashSales,
      withdrawals: calc.withdrawals, expected: calc.expected,
      counted: data.counted_amount, difference, pendingCount: calc.pending.length,
    };
  });
