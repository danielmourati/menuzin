import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { computeUnitPrice, type CartItem } from "@/lib/cart-context";
import { brl } from "@/lib/format";

type Props = {
  items: CartItem[];
  onUpdate: (uid: string, qty: number) => void;
  onRemove: (uid: string) => void;
  onEditItem?: (item: CartItem) => void;
  onAddMore?: () => void;
};

/** Lista de itens compartilhada pela sacola desktop e pelo carrinho do checkout. */
export function CartItemsList({ items, onUpdate, onRemove, onEditItem, onAddMore }: Props) {
  return (
    <>
      <div className="divide-y">
        {items.map((item) => {
          const unit = computeUnitPrice(item);
          const detailParts: string[] = [];
          if (item.size) detailParts.push(item.size.name);
          if (item.flavors && item.flavors.length) {
            detailParts.push(item.flavors.map((flavor) => flavor.name).join(" + "));
          }
          if (item.groupOptions && item.groupOptions.length) {
            detailParts.push(item.groupOptions.map((option) => option.name).join(", "));
          }
          if (item.addons.length)
            detailParts.push(item.addons.map((addon) => addon.name).join(", "));
          const isFreeGift = item.note === "🎁 Brinde";

          return (
            <div key={item.uid} className="px-4 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">
                    {item.product.name}
                    {isFreeGift && (
                      <span className="ml-2 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold uppercase text-success">
                        Brinde
                      </span>
                    )}
                  </p>
                  {detailParts.length > 0 && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {detailParts.join(" · ")}
                    </p>
                  )}
                  <p className="mt-2 font-bold">{isFreeGift ? "Grátis" : brl(unit * item.qty)}</p>
                </div>
                {!isFreeGift && onEditItem && (
                  <button
                    type="button"
                    className="shrink-0 text-sm font-semibold text-primary"
                    onClick={() => {
                      onRemove(item.uid);
                      onEditItem(item);
                    }}
                  >
                    Alterar
                  </button>
                )}
              </div>
              {!isFreeGift && (
                <div className="mt-3 flex justify-end">
                  <div className="flex items-center gap-2 rounded-lg bg-muted px-2 py-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-primary"
                      aria-label={
                        item.qty === 1
                          ? `Remover ${item.product.name}`
                          : `Diminuir quantidade de ${item.product.name}`
                      }
                      onClick={() =>
                        item.qty === 1 ? onRemove(item.uid) : onUpdate(item.uid, item.qty - 1)
                      }
                    >
                      {item.qty === 1 ? (
                        <Trash2 className="h-4 w-4" />
                      ) : (
                        <Minus className="h-4 w-4" />
                      )}
                    </Button>
                    <span
                      className="w-6 text-center text-sm font-semibold"
                      aria-label={`Quantidade: ${item.qty}`}
                    >
                      {item.qty}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-primary"
                      aria-label={`Aumentar quantidade de ${item.product.name}`}
                      onClick={() => onUpdate(item.uid, item.qty + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {onAddMore && (
        <div className="px-4 py-6 text-center">
          <button type="button" onClick={onAddMore} className="text-sm font-bold text-primary">
            Adicionar mais itens
          </button>
        </div>
      )}
    </>
  );
}
