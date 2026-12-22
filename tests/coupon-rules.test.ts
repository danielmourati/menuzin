import { describe, it, expect } from "vitest";
import { canActivateCoupon, couponDiscount, couponMissingAmount, couponMinOrderMessage } from "../src/lib/coupon-rules";

const junin = { discount_type: "percent", discount_value: 5, min_order_total: 50 };

describe("pedido mínimo do cupom", () => {
  it("subtotal R$ 15 com mínimo R$ 50 → sem desconto, faltam R$ 35", () => {
    expect(couponDiscount(junin, 15)).toBe(0);
    expect(couponMissingAmount(junin, 15)).toBe(35);
  });
  it("subtotal R$ 50 atinge o mínimo → 5% = R$ 2,50", () => {
    expect(couponMissingAmount(junin, 50)).toBe(0);
    expect(couponDiscount(junin, 50)).toBe(2.5);
  });
  it("Ativar só é liberado quando o subtotal atinge o valor mínimo", () => {
    expect(canActivateCoupon(junin, 49.99)).toBe(false);
    expect(canActivateCoupon(junin, 50)).toBe(true);
  });
  it("um centavo abaixo do mínimo não recebe desconto", () => {
    expect(couponDiscount(junin, 49.99)).toBe(0);
  });
  it("cupom de valor fixo nunca passa do subtotal", () => {
    expect(couponDiscount({ discount_type: "fixed", discount_value: 20, min_order_total: 0 }, 12)).toBe(12);
  });
  it("mensagem do mínimo em reais com vírgula", () => {
    expect(couponMinOrderMessage(junin)).toBe("Pedido mínimo de R$ 50,00 para este cupom");
  });
});
