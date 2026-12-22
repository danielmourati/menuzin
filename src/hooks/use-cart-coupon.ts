import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCart } from "@/lib/cart-context";
import { brl } from "@/lib/format";
import { couponDiscount, couponMissingAmount } from "@/lib/coupon-rules";
import {
  listPublicCoupons,
  validateCoupon,
  type PublicCoupon,
  type ValidatedCoupon,
} from "@/lib/coupons.functions";

type Options = {
  slug: string;
  subtotal: number;
  enabled: boolean;
};

/** Mantém o cupom do carrinho sincronizado com o subtotal e com a validação do servidor. */
export function useCartCoupon({ slug, subtotal, enabled }: Options) {
  const { activeCouponCode, setActiveCouponCode, clearActiveCoupon } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<ValidatedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponHint, setCouponHint] = useState<string | null>(null);

  const { data: publicCouponsData } = useQuery({
    queryKey: ["public-coupons", slug],
    queryFn: () =>
      slug
        ? listPublicCoupons({ data: { slug } })
        : Promise.resolve({ coupons: [] as PublicCoupon[], requestedCoupon: null }),
    enabled: !!slug && enabled,
    staleTime: 60_000,
  });
  const storeCoupons = publicCouponsData?.coupons ?? [];

  const usableCoupon =
    appliedCoupon && couponMissingAmount(appliedCoupon, subtotal) === 0 ? appliedCoupon : null;
  const discount = usableCoupon ? couponDiscount(usableCoupon, subtotal) : 0;

  const activateCoupon = (code: string) => {
    setCouponHint(null);
    setCouponInput(code);
    setActiveCouponCode(code);
    const coupon = storeCoupons.find((item) => item.code.toUpperCase() === code);
    const missing = coupon ? couponMissingAmount(coupon, subtotal) : 0;
    if (missing > 0) {
      toast.info(`Cupom ${code} ativado. Faltam ${brl(missing)} em itens para o desconto valer.`);
    } else {
      toast.success(`Cupom ${code} ativado!`);
    }
  };

  useEffect(() => {
    if (!enabled || !slug) return;
    const targetCode = (activeCouponCode || couponInput || "").trim().toUpperCase();
    if (!targetCode) {
      setAppliedCoupon(null);
      setCouponHint(null);
      return;
    }

    if (!couponInput && activeCouponCode) {
      setCouponInput(activeCouponCode);
    }

    if (subtotal <= 0) {
      setAppliedCoupon(null);
      setCouponHint(null);
      return;
    }

    let cancelled = false;
    setCouponLoading(true);
    validateCoupon({
      data: { tenant_slug: slug, code: targetCode, subtotal },
    })
      .then((res) => {
        if (cancelled) return;
        setAppliedCoupon(res);
        setCouponHint(null);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setAppliedCoupon(null);
        if (err.message && err.message.toLowerCase().includes("pedido mínimo")) {
          setCouponHint(err.message);
        } else {
          setCouponHint(null);
          if (activeCouponCode && targetCode === activeCouponCode) {
            clearActiveCoupon();
            toast.error(
              `Cupom indisponível: ${err.message || "este cupom foi desativado ou expirou."}`,
            );
          }
        }
      })
      .finally(() => {
        if (!cancelled) setCouponLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // A digitação valida ao aplicar; a ativação passa por activeCouponCode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, slug, activeCouponCode, subtotal]);

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || !slug) return;
    setCouponLoading(true);
    setCouponHint(null);
    try {
      const res = await validateCoupon({
        data: { tenant_slug: slug, code, subtotal },
      });
      setAppliedCoupon(res);
      setActiveCouponCode(res.code);
      toast.success(`Cupom ${res.code} aplicado!`);
    } catch (error) {
      setAppliedCoupon(null);
      const message = (error as Error).message || "Cupom inválido";
      if (message.toLowerCase().includes("pedido mínimo")) {
        setActiveCouponCode(code);
        setCouponHint(message);
      } else {
        toast.error(message);
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const changeCouponInput = (value: string) => {
    setCouponInput(value.toUpperCase());
    setCouponHint(null);
  };

  const resetCoupon = () => {
    setAppliedCoupon(null);
    setCouponHint(null);
    setCouponInput("");
  };

  const removeCoupon = () => {
    resetCoupon();
    clearActiveCoupon();
  };

  return {
    activeCouponCode,
    appliedCoupon,
    setAppliedCoupon,
    couponInput,
    couponLoading,
    couponHint,
    storeCoupons,
    usableCoupon,
    discount,
    activateCoupon,
    applyCoupon,
    changeCouponInput,
    resetCoupon,
    removeCoupon,
    clearActiveCoupon,
  };
}
