// Regras puras de cupom, usadas igualmente pelo carrinho e pelo servidor.
export type CouponRule = {
  discount_type: string;
  discount_value: number | string;
  min_order_total?: number | string | null;
};

const cents = (n: number) => Math.round(n * 100) / 100;

/** Quanto falta no subtotal dos itens para atingir o pedido mínimo do cupom (0 = atingido). */
export function couponMissingAmount(coupon: CouponRule, subtotal: number): number {
  const min = Number(coupon.min_order_total ?? 0);
  if (!(min > 0)) return 0;
  return Math.max(0, cents(min - subtotal));
}

/** A ativação manual só é permitida quando o pedido mínimo já foi atingido. */
export function canActivateCoupon(coupon: CouponRule, subtotal: number): boolean {
  return couponMissingAmount(coupon, subtotal) === 0;
}

/** Desconto do cupom para o subtotal; 0 enquanto o pedido mínimo não for atingido. */
export function couponDiscount(coupon: CouponRule, subtotal: number): number {
  if (subtotal <= 0 || couponMissingAmount(coupon, subtotal) > 0) return 0;
  const value = Number(coupon.discount_value);
  if (!(value > 0)) return 0;
  const raw = coupon.discount_type === "percent" ? (subtotal * value) / 100 : value;
  return cents(Math.min(raw, subtotal));
}

export function couponMinOrderMessage(coupon: CouponRule): string {
  const min = Number(coupon.min_order_total ?? 0);
  return `Pedido mínimo de R$ ${min.toFixed(2).replace(".", ",")} para este cupom`;
}
