import { Check, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { brl } from "@/lib/format";
import { canActivateCoupon, couponMissingAmount } from "@/lib/coupon-rules";
import type { PublicCoupon } from "@/lib/coupons.functions";

type Props = {
  coupons: PublicCoupon[];
  subtotal: number;
  activeCode: string | null;
  loading: boolean;
  onActivate: (code: string) => void;
  onRemove: () => void;
};

/** Cupons ativos da loja dentro do carrinho, com ativação e aviso de pedido mínimo. */
export function CartCouponList({ coupons, subtotal, activeCode, loading, onActivate, onRemove }: Props) {
  if (coupons.length === 0) return null;
  return (
    <ul className="mb-3 space-y-2">
      {coupons.map((c) => {
        const code = c.code.toUpperCase();
        const isActive = activeCode === code;
        const missing = couponMissingAmount(c, subtotal);
        const reached = canActivateCoupon(c, subtotal);
        const applied = isActive && reached;
        const label = c.discount_type === "percent" ? `${c.discount_value}% OFF` : `${brl(c.discount_value)} OFF`;
        const progress = c.min_order_total > 0 ? Math.min(100, Math.round((subtotal / c.min_order_total) * 100)) : 100;
        return (
          <li
            key={code}
            className={`rounded-xl border p-3 ${applied ? "border-success/40 bg-success/10" : isActive ? "border-primary/40 bg-primary/5" : "bg-background"}`}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Ticket className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate font-mono text-sm font-bold">{code}</span>
                  <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{label}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {c.min_order_total > 0 ? `Pedido mínimo de ${brl(c.min_order_total)}` : "Sem pedido mínimo"}
                  {c.valid_until ? ` · até ${new Date(c.valid_until).toLocaleDateString("pt-BR")}` : ""}
                </p>
              </div>
              {isActive ? (
                <Button size="sm" variant="outline" className="h-8 shrink-0" onClick={onRemove}>
                  Remover
                </Button>
              ) : (
                <Button size="sm" className="h-8 shrink-0" disabled={loading || !reached} onClick={() => onActivate(code)}>
                  Ativar
                </Button>
              )}
            </div>
            {applied && (
              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-success">
                <Check className="h-3.5 w-3.5" /> Cupom ativo neste pedido
              </p>
            )}
            {!reached && (
              <div className="mt-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Faltam {brl(missing)} para usar este cupom
                  {isActive ? " — o desconto entra sozinho ao atingir o mínimo." : ""}
                </p>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
