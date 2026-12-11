import { useMemo, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useQuery } from "@tanstack/react-query";
import { listCustomerOrders } from "@/lib/customers.functions";
import { useCustomerProfile, type LocalRecentOrder } from "@/lib/customer-profile";
import { useCart, type CartItem } from "@/lib/cart-context";
import { buildRepeatCartItems } from "@/lib/repeat-order";
import { brl, modeLabel } from "@/lib/format";
import { Link } from "@tanstack/react-router";
import { Loader2, Receipt, ArrowRight, Store, RotateCcw, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import type { Product } from "@/lib/domain-types";
import { toast } from "sonner";

const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  aceito: "Aceito",
  preparo: "Em preparo",
  saiu_entrega: "Saiu para entrega",
  pronto_retirada: "Pronto para retirada",
  servido: "Servido",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
  mal_sucedido: "Não finalizado",
};

export function StorefrontOrdersDrawer({
  open,
  onOpenChange,
  slug,
  products,
  canOrder = true,
  onOpenCart,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  products?: Product[];
  canOrder?: boolean;
  onOpenCart?: () => void;
}) {
  const profile = useCustomerProfile();
  const { items: cartItems, add, clear } = useCart();
  const [pendingRepeat, setPendingRepeat] = useState<{
    items: Omit<CartItem, "uid">[];
    unavailableNames: string[];
  } | null>(null);

  const canQuery = !!profile?.phone && !!profile?.token && open;
  const { data, isLoading } = useQuery({
    queryKey: ["customer-orders", profile?.phone],
    queryFn: () =>
      listCustomerOrders({ data: { phone: profile!.phone, token: profile!.token! } }),
    enabled: canQuery,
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
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [data?.orders, profile?.recentOrders, slug]);

  const applyRepeat = (
    built: { items: Omit<CartItem, "uid">[]; unavailableNames: string[] },
    replace: boolean,
  ) => {
    if (replace) clear();
    for (const it of built.items) add(it);
    if (built.unavailableNames.length > 0) {
      toast.info(
        `${built.items.length} item(ns) adicionado(s). Indisponível hoje: ${built.unavailableNames.slice(0, 2).join(", ")}${built.unavailableNames.length > 2 ? "…" : ""}`,
      );
    } else {
      toast.success("Itens adicionados ao carrinho!");
    }
    onOpenChange(false);
    onOpenCart?.();
  };

  const handleRepeat = (o: LocalRecentOrder) => {
    if (!canOrder) {
      toast.error("Esta loja está fechada no momento.");
      return;
    }
    if (!products?.length || !o.items?.length) {
      toast.error("Não foi possível carregar os itens deste pedido.");
      return;
    }
    const built = buildRepeatCartItems(o.items, products);
    if (built.items.length === 0) {
      toast.error("Os itens deste pedido não estão mais disponíveis hoje.");
      return;
    }
    if (cartItems.length > 0) {
      setPendingRepeat(built);
      return;
    }
    applyRepeat(built, false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto px-4 pb-8 pt-4 sm:max-w-md mx-auto">
          <SheetHeader className="mb-4 text-left">
            <SheetTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Seus Pedidos
            </SheetTitle>
          </SheetHeader>

          {!profile?.phone && orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Receipt className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">Nenhum pedido encontrado</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Você ainda não fez nenhum pedido nesta loja.
              </p>
            </div>
          ) : isLoading && orders.length === 0 ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Store className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">Nenhum pedido encontrado</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Você ainda não fez pedidos nesta loja.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((o) => {
                const isFinal = ["finalizado", "cancelado", "mal_sucedido"].includes(o.status);
                const canRepeat = !!products?.length && (o.items?.length ?? 0) > 0 && canOrder;
                return (
                  <div
                    key={o.id}
                    className="rounded-xl border bg-card p-3.5 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-sm">Pedido #{o.number}</span>
                          <Badge variant={isFinal ? "secondary" : "default"} className="text-[10px]">
                            {STATUS_LABEL[o.status] ?? o.status}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {modeLabel[o.mode] ?? o.mode}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(o.created_at).toLocaleDateString("pt-BR", {
                            day: "2-digit",
                            month: "long",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        {o.pickup_location?.name && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                            <MapPin className="h-3 w-3" /> Unidade: {o.pickup_location.name}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-bold text-primary shrink-0">{brl(o.total)}</span>
                    </div>

                    {o.items.length > 0 && (
                      <div className="rounded-lg bg-muted/40 px-2.5 py-2 text-xs text-muted-foreground space-y-0.5">
                        {o.items.slice(0, 4).map((it, i) => (
                          <p key={i} className="truncate">
                            <strong className="text-foreground">{it.qty}x</strong> {it.name_snapshot}
                          </p>
                        ))}
                        {o.items.length > 4 && (
                          <p className="text-[11px] italic">+ {o.items.length - 4} item(ns)</p>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-0.5">
                      <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1">
                        <Link
                          to="/$slug/acompanhar/$orderId"
                          params={{ slug, orderId: o.id }}
                          onClick={() => onOpenChange(false)}
                        >
                          {isFinal ? "Detalhes" : "Acompanhar"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      {canRepeat && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleRepeat(o)}
                          className="h-8 text-xs gap-1.5 font-semibold"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Repetir pedido
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SheetContent>
      </Sheet>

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
    </>
  );
}
