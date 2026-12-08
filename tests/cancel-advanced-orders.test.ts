import { describe, expect, test } from "bun:test";
import { nextStatuses } from "../src/lib/format";
describe("cancelar pedidos em estados avançados", () => {
  test("retirada pronta pode ser cancelada", () => expect(nextStatuses("retirada", "pronto_retirada")).toContain("cancelado"));
  test("saiu para entrega pode ser cancelado", () => expect(nextStatuses("entrega", "saiu_entrega")).toContain("cancelado"));
  test("servido pode ser cancelado", () => expect(nextStatuses("consumo_local", "servido")).toContain("cancelado"));
  test("finalizado não pode", () => expect(nextStatuses("retirada", "finalizado")).toEqual([]));
});
