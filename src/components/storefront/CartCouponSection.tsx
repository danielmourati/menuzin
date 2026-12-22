import { Loader2, Ticket, X as XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { brl } from "@/lib/format";
import type { PublicCoupon, ValidatedCoupon } from "@/lib/coupons.functions";
import { CartCouponList } from "@/components/storefront/CartCouponList";

type Props = {
  coupons: PublicCoupon[];
  subtotal: number;
  activeCode: string | null;
  usableCoupon: ValidatedCoupon | null;
  discount: number;
  input: string;
  loading: boolean;
  hint: string | null;
  onInputChange: (value: string) => void;
  onActivate: (code: string) => void;
  onApply: () => void;
  onRemove: () => void;
  allowManualEntry?: boolean;
  className?: string;
};

/** Cupons e desconto compartilhados pela sacola desktop e pelo checkout. */
export function CartCouponSection({
  coupons,
  subtotal,
  activeCode,
  usableCoupon,
  discount,
  input,
  loading,
  hint,
  onInputChange,
  onActivate,
  onApply,
  onRemove,
  allowManualEntry = true,
  className = "",
}: Props) {
  const activeCouponListed =
    !!activeCode && coupons.some((coupon) => coupon.code.toUpperCase() === activeCode);

  return (
    <div className={`rounded-2xl border bg-card p-4 ${className}`}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Ticket className="h-4 w-4 text-primary" /> Cupom de desconto
        </div>
        {usableCoupon && discount > 0 && (
          <span className="text-xs font-bold text-success">- {brl(discount)}</span>
        )}
      </div>
      <CartCouponList
        coupons={coupons}
        subtotal={subtotal}
        activeCode={activeCode}
        loading={loading}
        onActivate={onActivate}
        onRemove={onRemove}
      />
      {activeCouponListed ? null : usableCoupon ? (
        <div className="flex items-center justify-between rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5">
          <div className="text-sm">
            <div className="flex items-center gap-2">
              <p className="font-mono font-bold text-success">{usableCoupon.code}</p>
              <span className="rounded-md bg-success/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-success">
                Aplicado
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-success">
              Desconto de {brl(discount)} aplicado
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-8 w-8 text-success hover:bg-success/20"
            onClick={onRemove}
            title="Remover cupom"
            aria-label="Remover cupom"
          >
            <XIcon className="h-4 w-4" />
          </Button>
        </div>
      ) : allowManualEntry ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              placeholder="Digite o código"
              aria-label="Digite o código do cupom"
              className="h-10 font-mono uppercase"
              maxLength={40}
            />
            <Button
              type="button"
              onClick={onApply}
              disabled={loading || !input}
              className="h-10 px-4"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Aplicar"}
            </Button>
          </div>
          {hint && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs leading-relaxed text-amber-600 dark:text-amber-400">
              💡 {hint}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
