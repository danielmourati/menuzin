import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw, Clock, ArrowRight, Receipt, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { listCustomerOrders } from "@/lib/customers.functions";
import { useCustomerProfile, type LocalRecentOrder } from "@/lib/customer-profile";
import { useCart, type CartItem } from "@/lib/cart-context";
import { buildRepeatCartItems } from "@/lib/repeat-order";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/domain-types";
import { toast } from "sonner";

const STATUS_LABEL: Record<string, string> = {
  novo: "Recebido",
  aceito: "Aceito",
  preparo: "Em preparo",
  saiu_entrega: "Saiu para entrega",
  pronto_retirada: "Pronto p/ retirada",
  servido: "Servido",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

function formatShortDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
    });
  } catch {
    return "";
  }
}

export function RecentOrdersSection({
  slug,
  products,
  canOrder,
  onOpenCart,
}: {
  slug: string;
  products: Product[];
  canOrder: boolean;
  onOpenCart: () => void;
}) {
  const profile = useCustomerProfile();
  const { items: cartItems, add, clear } = useCart();
  const [pendingRepeat, setPendingRepeat] = useState<{
    items: Omit<CartItem, "uid">[];
    unavailableNames: string[];
  } | null>(null);

  const canQuery = !!profile?.phone && !!profile?.token;
  const { data } = useQuery({
    queryKey: ["customer-orders", profile?.phone],
    queryFn: () =>
      listCustomerOrders({ data: { phone: profile!.phone, token: profile!.token! } }),
    enabled: canQuery,
    staleTime: 30_000,
  });

  const orders = useMemo<LocalRecentOrder[]>(() => {
    const map = new Map<string, LocalRecentOrder>();
    for (const o of data?.orders ?? []) {
      if (o.tenant_slug !== slug) continue;
      map.set(o.id, {
        id: o.id,
        number: o.number,
        tenant_slug: o.tenant_slug,
        status: o.status,
        mode: o.mode,
        payment_label: o.payment_label,
        pickup_location: o.pickup_location,
        total: o.total,
        created_at: o.created_at,
        items: o.items ?? [],
      });
    }
    for (const local of profile?.recentOrders ?? []) {
      if (local.tenant_slug !== slug) continue;
      if (!map.has(local.id)) map.set(local.id, local);
    }
    return Array.from(map.values())
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6);
  }, [data?.orders, profile?.recentOrders, slug]);

  if (orders.length === 0) return null;

  const activeOrder = orders.find((o) => !["finalizado", "cancelado", "mal_sucedido"].includes(o.status));
  const repeatableOrders = orders.filter((o) => (o.items?.length ?? 0) > 0).slice(0, 4);

  const applyRepeat = (built: { items: Omit<CartItem, "uid">[]; unavailableNames: string[] }, replace: boolean) => {
    if (replace) clear();
    for (const it of built.items) add(it);
    if (built.unavailableNames.length > 0) {
      toast.info(
        `${built.items.length} item(ns) adicionado(s). Indisponível hoje: ${built.unavailableNames.slice(0, 2).join(", ")}${built.unavailableNames.length > 2 ? "…" : ""}`,
      );
    } else {
      toast.success("Itens do pedido adicionados ao carrinho!");
    }
    onOpenCart();
  };

  const handleRepeatClick = (order: LocalRecentOrder) => {
    if (!canOrder) {
      toast.error("Esta loja está fechada no momento.");
      return;
    }
    const built = buildRepeatCartItems(order.items, products);
    if (built.items.length === 0) {
      toast.error("Os itens deste pedido não estão mais disponíveis no cardápio atual.");
      return;
    }
    if (cartItems.length > 0) {
      setPendingRepeat(built);
      return;
    }
    applyRepeat(built, false);
  };

  return (
    <section className="mb-4 space-y-2.5">
      {activeOrder && (
        <Link
          to="/$slug/acompanhar/$orderId"
          params={{ slug, orderId: activeOrder.id }}
          className="flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm transition hover:bg-primary/15"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Clock className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-bold text-foreground truncate">
                Pedido #{activeOrder.number} · {STATUS_LABEL[activeOrder.status] ?? activeOrder.status}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                Toque para acompanhar em tempo real
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
        </Link>
      )}

      {repeatableOrders.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Receipt className="h-4 w-4 text-primary" />
              Peça novamente
            </h2>
          </div>
          <div className="-mx-4 overflow-x-auto px-4 scrollbar-hide">
            <div className="flex gap-2.5 pb-1">
              {repeatableOrders.map((o) => {
                const summary = o.items
                  .slice(0, 2)
                  .map((it) => `${it.qty}x ${it.name_snapshot}`)
                  .join(", ");
                const extraCount = o.items.length > 2 ? ` +${o.items.length - 2}` : "";
                return (
                  <div
                    key={o.id}
                    className="flex w-[250px] shrink-0 flex-col justify-between rounded-2xl border bg-card p-3 shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">Pedido #{o.number}</span>
                        <span className="text-[11px] text-muted-foreground">{formatShortDate(o.created_at)}</span>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground leading-snug">
                        {summary}
                        {extraCount}
                      </p>
                      {o.pickup_location?.name && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary">
                          <MapPin className="h-3 w-3" /> {o.pickup_location.name}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2">
                      <span className="text-xs font-bold text-primary">{brl(o.total)}</span>
                      <div className="flex items-center gap-1.5">
                        <Link
                          to="/$slug/acompanhar/$orderId"
                          params={{ slug, orderId: o.id }}
                          className="text-[11px] font-medium text-muted-foreground hover:text-foreground px-1.5 py-1"
                        >
                          Ver
                        </Link>
                        {canOrder && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleRepeatClick(o)}
                            className="h-7 rounded-full border-primary/40 px-2.5 text-[11px] font-semibold text-primary hover:bg-primary hover:text-primary-foreground gap-1"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Repetir
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <AlertDialog open={!!pendingRepeat} onOpenChange={(v) => !v && setPendingRepeat(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Seu carrinho já tem itens</AlertDialogTitle>
            <AlertDialogDescription>
              Como deseja aproveitar este pedido anterior?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (pendingRepeat) applyRepeat(pendingRepeat, false);
                setPendingRepeat(null);
              }}
            >
              Somar ao carrinho
            </Button>
            <AlertDialogAction
              onClick={() => {
                if (pendingRepeat) applyRepeat(pendingRepeat, true);
                setPendingRepeat(null);
              }}
            >
              Substituir carrinho
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
