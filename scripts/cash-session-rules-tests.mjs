import assert from "node:assert/strict";
import {
  buildRetroactiveShiftWindows,
  driverDeliveryTimestamp,
  firstDispatchByOrder,
  isInShiftWindow,
  orderShiftTimestamp,
  spDayBoundsIso,
} from "../src/lib/cash-session-rules.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`✓ ${name}`);
}

const shift06 = {
  opened_at: "2026-12-06T18:00:00.000-03:00",
  closed_at: "2026-12-06T23:59:00.000-03:00",
};
const shift08 = {
  opened_at: "2026-12-08T18:30:00.000-03:00",
  closed_at: "2026-12-08T23:59:00.000-03:00",
};
const shift09 = {
  opened_at: "2026-12-09T18:00:00.000-03:00",
  closed_at: "2026-12-09T23:59:00.000-03:00",
};

test("Caso real Pastelão Sousa (#1750): criado e despachado em 08/12, finalizado em 09/12 fica 100% em 08/12 (entregador e caixa)", () => {
  const order = {
    id: "ord-1750",
    status: "finalizado",
    created_at: "2026-12-08T19:05:56.814-03:00",
    completed_at: "2026-12-09T18:58:08.968-03:00",
  };
  const completedMap = new Map([[order.id, order.completed_at]]);
  const dispatchMap = firstDispatchByOrder(
    [
      { order_id: "ord-1750", created_at: "2026-12-08T19:17:49.500-03:00" },
      { order_id: "ord-1750", created_at: "2026-12-08T19:17:49.655-03:00" },
    ],
    completedMap,
  );

  // Entrega do Júlio César pertence SOMENTE ao turno 08/12
  const driverTs = driverDeliveryTimestamp(order, dispatchMap.get("ord-1750"));
  assert.equal(isInShiftWindow(driverTs, shift08.opened_at, shift08.closed_at, true), true);
  assert.equal(isInShiftWindow(driverTs, shift09.opened_at, shift09.closed_at, true), false);

  // Financeiro/lista do turno também pertence SOMENTE ao turno 08/12 (não contamina 09/12 ao finalizar em massa)
  const orderTs = orderShiftTimestamp(order);
  assert.equal(isInShiftWindow(orderTs, shift08.opened_at, shift08.closed_at, true), true);
  assert.equal(isInShiftWindow(orderTs, shift09.opened_at, shift09.closed_at, true), false);
});

test("Caso real Pastelão Sousa (#1738): 3º evento saiu_entrega após finalização em 08/12 não move pedido de 06/12 para 08/12", () => {
  const order = {
    id: "ord-1738",
    status: "finalizado",
    created_at: "2026-12-06T21:32:54.389-03:00",
    completed_at: "2026-12-08T19:02:33.975-03:00",
  };
  const completedMap = new Map([[order.id, order.completed_at]]);
  const dispatchMap = firstDispatchByOrder(
    [
      { order_id: "ord-1738", created_at: "2026-12-06T21:45:10.100-03:00" },
      { order_id: "ord-1738", created_at: "2026-12-06T21:45:10.250-03:00" },
      // Evento anômalo 0,5s após a finalização em 08/12
      { order_id: "ord-1738", created_at: "2026-12-08T19:02:34.534-03:00" },
    ],
    completedMap,
  );

  const driverTs = driverDeliveryTimestamp(order, dispatchMap.get("ord-1738"));
  assert.equal(isInShiftWindow(driverTs, shift06.opened_at, shift06.closed_at, true), true);
  assert.equal(isInShiftWindow(driverTs, shift08.opened_at, shift08.closed_at, true), false);

  const orderTs = orderShiftTimestamp(order);
  assert.equal(isInShiftWindow(orderTs, shift06.opened_at, shift06.closed_at, true), true);
  assert.equal(isInShiftWindow(orderTs, shift08.opened_at, shift08.closed_at, true), false);
});

test("Regressão #1047: pedido criado dias antes e despachado pela 1ª vez no turno atual conta para o entregador no turno do despacho", () => {
  const shift02 = {
    opened_at: "2026-10-02T17:00:00.000-03:00",
    closed_at: "2026-10-02T23:59:00.000-03:00",
  };
  const shift09Oct = {
    opened_at: "2026-10-09T17:00:00.000-03:00",
    closed_at: "2026-10-09T23:59:00.000-03:00",
  };
  const order = {
    id: "ord-1047",
    status: "finalizado",
    created_at: "2026-10-02T20:00:00.000-03:00",
    completed_at: "2026-10-09T21:00:00.000-03:00",
  };
  const dispatchMap = firstDispatchByOrder(
    [{ order_id: "ord-1047", created_at: "2026-10-09T20:30:00.000-03:00" }],
    new Map([[order.id, order.completed_at]]),
  );

  const driverTs = driverDeliveryTimestamp(order, dispatchMap.get("ord-1047"));
  assert.equal(isInShiftWindow(driverTs, shift02.opened_at, shift02.closed_at, true), false);
  assert.equal(isInShiftWindow(driverTs, shift09Oct.opened_at, shift09Oct.closed_at, true), true);
});

test("Pedido criado no fim do turno 08/12 e despachado só no turno 09/12 conta para o entregador apenas em 09/12", () => {
  const order = {
    id: "ord-late",
    status: "saiu_entrega",
    created_at: "2026-12-08T23:55:00.000-03:00",
    completed_at: null,
  };
  const dispatchMap = firstDispatchByOrder([
    { order_id: "ord-late", created_at: "2026-12-09T18:10:00.000-03:00" },
  ]);

  const driverTs = driverDeliveryTimestamp(order, dispatchMap.get("ord-late"));
  assert.equal(isInShiftWindow(driverTs, shift08.opened_at, shift08.closed_at, true), false);
  assert.equal(isInShiftWindow(driverTs, shift09.opened_at, shift09.closed_at, true), true);
});

test("Fronteira exata entre turnos consecutivos (closed_at === next.opened_at) pertence apenas ao segundo turno", () => {
  const boundary = "2026-12-09T00:00:00.000-03:00";
  const prevClosed = isInShiftWindow(boundary, "2026-12-08T17:00:00.000-03:00", boundary, true);
  const nextOpen = isInShiftWindow(boundary, boundary, "2026-12-09T23:00:00.000-03:00", true);
  assert.equal(prevClosed, false);
  assert.equal(nextOpen, true);
});

test("firstDispatchByOrder deduplica registros duplicados de saiu_entrega e ignora eventos após completed_at", () => {
  const map = firstDispatchByOrder(
    [
      { order_id: "o1", created_at: "2026-12-08T20:00:00.250Z" },
      { order_id: "o1", created_at: "2026-12-08T20:00:00.000Z" },
      { order_id: "o1", created_at: "2026-12-09T22:00:00.000Z" },
    ],
    new Map([["o1", "2026-12-09T21:59:59.000Z"]]),
  );
  assert.equal(map.size, 1);
  assert.equal(map.get("o1"), "2026-12-08T20:00:00.000Z");
});

test("spDayBoundsIso aplica fuso fixo São Paulo (UTC-3) para evitar deslocamento de 21h-23h59 para o dia seguinte", () => {
  const { fromISO, toISO } = spDayBoundsIso("2026-12-08", "2026-12-08");
  assert.equal(fromISO, "2026-12-08T03:00:00.000Z");
  assert.equal(toISO, "2026-12-09T02:59:59.999Z");

  const orderAt2230BRT = "2026-12-09T01:30:00.000Z"; // 22:30 do dia 08/12 em São Paulo
  assert.equal(orderAt2230BRT >= fromISO && orderAt2230BRT <= toISO, true);

  const day09 = spDayBoundsIso("2026-12-09", "2026-12-09");
  assert.equal(orderAt2230BRT >= day09.fromISO && orderAt2230BRT <= day09.toISO, false);
});

test("buildRetroactiveShiftWindows divide pedidos fora de turno ao redor de um turno existente sem nunca sobrepô-lo", () => {
  const existing = [
    {
      opened_at: "2026-12-08T17:00:00.000-03:00",
      closed_at: "2026-12-08T22:00:00.000-03:00",
    },
  ];
  const orders = [
    { status: "finalizado", created_at: "2026-12-08T15:00:00.000-03:00", completed_at: "2026-12-09T19:00:00.000-03:00" },
    { status: "finalizado", created_at: "2026-12-08T16:59:45.000-03:00", completed_at: "2026-12-09T19:00:00.000-03:00" },
    // Dentro do turno existente (deve ser ignorado)
    { status: "finalizado", created_at: "2026-12-08T19:00:00.000-03:00", completed_at: "2026-12-09T19:00:00.000-03:00" },
    // Depois do turno existente
    { status: "finalizado", created_at: "2026-12-08T22:15:00.000-03:00", completed_at: "2026-12-09T19:00:00.000-03:00" },
  ];

  const windows = buildRetroactiveShiftWindows(orders, existing);
  assert.equal(windows.length, 2, "Deve gerar 2 janelas separadas (antes e depois do turno existente)");

  const existingStart = new Date(existing[0].opened_at).getTime();
  const existingEnd = new Date(existing[0].closed_at).getTime();
  for (const w of windows) {
    const ws = new Date(w.opened_at).getTime();
    const we = new Date(w.closed_at).getTime();
    assert.equal(ws < we, true, "Janela deve ter opened_at < closed_at");
    const overlaps = ws < existingEnd && we > existingStart;
    assert.equal(overlaps, false, "Janela retroativa NÃO pode sobrepor turno existente");
  }
  assert.equal(windows[0].orders.length, 2);
  assert.equal(windows[1].orders.length, 1);
  assert.equal(
    isInShiftWindow(orderShiftTimestamp(orders[1]), windows[0].opened_at, windows[0].closed_at, true),
    true,
  );
  assert.equal(
    isInShiftWindow(orderShiftTimestamp(orders[1]), existing[0].opened_at, existing[0].closed_at, true),
    false,
  );
});

console.log(`\n${passed} testes de regras de turno/entrega passaram com sucesso.`);
