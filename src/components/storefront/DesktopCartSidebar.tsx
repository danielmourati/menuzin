import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart, type CartItem } from "@/lib/cart-context";
import { brl } from "@/lib/format";
import { useCartCoupon } from "@/hooks/use-cart-coupon";
import { CartItemsList } from "@/components/storefront/CartItemsList";
import { CartCouponSection } from "@/components/storefront/CartCouponSection";

type Props = {
  slug: string;
  canOrder: boolean;
  checkoutOpen: boolean;
  onContinue: () => void;
  onEditItem: (item: CartItem) => void;
};

/** Sacola persistente da vitrine em telas lg ou maiores. */
export function DesktopCartSidebar({
  slug,
  canOrder,
  checkoutOpen,
  onContinue,
  onEditItem,
}: Props) {
  const { items, update, remove, clear, count, subtotal } = useCart();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const updateMatch = () => setIsDesktop(media.matches);
    updateMatch();
    media.addEventListener("change", updateMatch);
    return () => media.removeEventListener("change", updateMatch);
  }, []);

  const coupon = useCartCoupon({
    slug,
    subtotal,
    enabled: isDesktop && canOrder && !checkoutOpen,
  });
  const productsTotal = Math.max(0, subtotal - coupon.discount);

  if (!isDesktop) return null;

  return (
    <section
      aria-label="Sua sacola"
      className="sticky top-4 flex max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-soft)]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-4">
        <div className="flex min-w-0 items-center gap-2">
          <ShoppingBag className="h-5 w-5 shrink-0 text-primary" />
          <h2 className="truncate text-lg font-bold">Sua sacola</h2>
          {count > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
              {count}
            </span>
          )}
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="shrink-0 text-xs font-semibold text-muted-foreground transition-colors hover:text-destructive"
          >
            Limpar
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center text-muted-foreground">
            <ShoppingBag className="h-10 w-10" />
            <p className="mt-3 text-sm">Sua sacola está vazia</p>
          </div>
        ) : (
          <>
            <CartItemsList
              items={items}
              onUpdate={update}
              onRemove={remove}
              onEditItem={onEditItem}
            />
            <CartCouponSection
              className="mx-4 mb-4"
              coupons={coupon.storeCoupons}
              subtotal={subtotal}
              activeCode={coupon.activeCouponCode}
              usableCoupon={coupon.usableCoupon}
              discount={coupon.discount}
              input={coupon.couponInput}
              loading={coupon.couponLoading}
              hint={coupon.couponHint}
              onInputChange={coupon.changeCouponInput}
              onActivate={coupon.activateCoupon}
              onApply={() => void coupon.applyCoupon()}
              onRemove={coupon.removeCoupon}
              allowManualEntry={false}
            />
          </>
        )}
      </div>

      <div className="shrink-0 border-t bg-card px-4 py-4">
        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between gap-3 text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums">{brl(subtotal)}</span>
          </div>
          {coupon.discount > 0 && (
            <div className="flex items-center justify-between gap-3 font-medium text-success">
              <span>Desconto</span>
              <span className="tabular-nums">− {brl(coupon.discount)}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 text-muted-foreground">
            <span>Taxa de entrega</span>
            <span className="text-right text-xs">Calculada na próxima etapa</span>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t pt-2">
            <span className="font-bold">Total dos produtos</span>
            <span className="text-xl font-extrabold tabular-nums text-primary">
              {brl(productsTotal)}
            </span>
          </div>
        </div>
        <Button
          type="button"
          className="mt-4 h-11 w-full rounded-xl font-bold"
          disabled={items.length === 0 || !canOrder}
          onClick={onContinue}
        >
          {canOrder ? "Continuar pedido" : "Pedidos indisponíveis"}
        </Button>
      </div>
    </section>
  );
}
