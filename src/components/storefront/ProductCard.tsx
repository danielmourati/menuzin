import { getPriceRange } from "@/lib/product-selection";
import { Badge } from "@/components/ui/badge";
import { Check, Flame, Plus } from "lucide-react";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/domain-types";
import { productImage, isDefaultProductImage } from "@/lib/product-image";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { ImageWithSkeleton } from "@/components/ui/image-with-skeleton";
import { useState } from "react";

export function ProductCard({
  product,
  onClick,
  view = "grid",
  showCategory = false,
  selectable = false,
  selected = false,
}: {
  showCategory?: boolean;
  product: Product;
  onClick: () => void;
  view?: "grid" | "list";
  selectable?: boolean;
  selected?: boolean;
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const unavailable = !product.available;
  const isPizza = product.categoryKind === "pizza";
  const range = getPriceRange(product.sizes);
  const minSizePrice = range.min ?? undefined;
  const showFromPrefix = isPizza || range.varies;
  const displayPrice = showFromPrefix && minSizePrice != null ? minSizePrice : (product.promoPrice ?? product.price);


  if (view === "list") {
    return (
      <button
        onClick={onClick}
        disabled={unavailable}
        className={`group relative flex w-full items-stretch gap-3 overflow-hidden rounded-2xl border p-2 text-left shadow-[var(--shadow-soft)] transition hover:border-primary/40 hover:shadow-md disabled:opacity-60 ${
          selectable && selected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "bg-card"
        }`}
      >
        {selectable && (
          <span
            aria-hidden="true"
            className={`ml-1 grid h-5 w-5 shrink-0 self-center place-items-center rounded border-2 transition ${
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-muted-foreground/40 bg-background"
            }`}
          >
            {selected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
          </span>
        )}
        <div
          className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:h-28 sm:w-28"
          onClick={(e) => {
            if (!isDefaultProductImage(product.image)) {
              e.stopPropagation();
              setLightboxOpen(true);
            }
          }}
        >
          <ImageWithSkeleton
            src={productImage(product.image)}
            alt={product.name}
            containerClassName="h-full w-full rounded-xl"
            className={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
              isDefaultProductImage(product.image) ? "object-contain p-3" : "object-cover"
            } ${!isDefaultProductImage(product.image) ? "cursor-zoom-in" : ""}`}
            loading="lazy"
            decoding="async"
          />
          {product.bestseller && (
            <span
              title="Mais vendido"
              aria-label="Mais vendido"
              className="pointer-events-none absolute right-1.5 top-1.5 z-10 grid h-6 w-6 place-items-center rounded-full bg-background/95 text-orange-500 shadow-sm ring-1 ring-orange-500/20"
            >
              <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
            </span>
          )}
          {unavailable && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-background/60">
              <Badge variant="secondary" className="text-[10px]">Indisponível</Badge>
            </div>
          )}
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col justify-center gap-1 py-1 pr-14">
          <h3 className="break-words text-[15px] font-bold leading-snug sm:text-[16px]">{product.name}</h3>{showCategory && product.category ? <p className="mt-0.5 truncate text-xs text-muted-foreground/80">{product.category}</p> : null}
          {product.description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
          )}
          <div className="mt-0.5">
            {showFromPrefix ? (
              <div className="flex flex-wrap items-baseline gap-x-1">
                <span className="text-xs text-muted-foreground">A partir de</span>
                <span className="text-[15px] font-bold sm:text-[16px] text-primary">{brl(displayPrice)}</span>
              </div>
            ) : product.promoPrice ? (
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-[15px] font-bold sm:text-[16px] text-primary">{brl(product.promoPrice)}</span>
                <span className="text-xs text-muted-foreground line-through">{brl(product.price)}</span>
              </div>
            ) : (
              <span className="text-[15px] font-bold sm:text-[16px] text-primary">{brl(product.price)}</span>
            )}
          </div>

          {!unavailable && (
            <span className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition group-hover:scale-110">
              {selectable && selected ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            </span>
          )}
        </div>
        <ImageLightbox
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
          src={productImage(product.image)}
          alt={product.name}
        />
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      disabled={unavailable}
      className={`group relative flex w-full flex-col overflow-hidden rounded-2xl border text-left shadow-[var(--shadow-soft)] transition hover:border-primary/40 hover:shadow-md disabled:opacity-60 ${
        selectable && selected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "bg-card"
      }`}
    >
      <div
        className="relative aspect-[4/3] w-full overflow-hidden bg-muted"
        onClick={(e) => {
          if (!isDefaultProductImage(product.image)) {
            e.stopPropagation();
            setLightboxOpen(true);
          }
        }}
      >
        {selectable && (
          <span
            aria-hidden="true"
            className={`absolute left-2 top-2 z-10 grid h-6 w-6 place-items-center rounded-md border-2 shadow-sm transition ${
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-white/90 bg-background/90"
            }`}
          >
            {selected && <Check className="h-4 w-4 stroke-[3]" />}
          </span>
        )}
        <ImageWithSkeleton
          src={productImage(product.image)}
          alt={product.name}
          containerClassName="h-full w-full"
          className={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
            isDefaultProductImage(product.image) ? "object-contain p-6" : "object-cover"
          } ${!isDefaultProductImage(product.image) ? "cursor-zoom-in" : ""}`}
          loading="lazy"
          decoding="async"
        />
        {product.bestseller && (
          <span
            title="Mais vendido"
            aria-label="Mais vendido"
            className="pointer-events-none absolute right-2 top-2 z-10 grid h-6 w-6 place-items-center rounded-full bg-background/95 text-orange-500 shadow-sm ring-1 ring-orange-500/20"
          >
            <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
          </span>
        )}
        {unavailable && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-background/60">
            <Badge variant="secondary">Indisponível</Badge>
          </div>
        )}
      </div>

      <div className="relative flex flex-1 flex-col gap-0.5 p-2.5">
        <h3 className="break-words text-[15px] font-bold leading-snug">{product.name}</h3>{showCategory && product.category ? <p className="mt-0.5 truncate text-xs text-muted-foreground/80">{product.category}</p> : null}
        {product.description && (
          <p className="line-clamp-2 text-[13px] text-muted-foreground">{product.description}</p>
        )}
        <div className="mt-auto pt-1 pr-10">
          {showFromPrefix ? (
            <div className="flex flex-wrap items-baseline gap-x-1">
              <span className="text-xs text-muted-foreground">A partir de</span>
              <span className="text-[15px] font-bold text-primary">{brl(displayPrice)}</span>
            </div>
          ) : product.promoPrice ? (
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-[15px] font-bold text-primary">{brl(product.promoPrice)}</span>
              <span className="text-xs text-muted-foreground line-through">{brl(product.price)}</span>
            </div>
          ) : (
            <span className="text-[15px] font-bold text-primary">{brl(product.price)}</span>
          )}
        </div>

        {!unavailable && (
          <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition group-hover:scale-110">
            {selectable && selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </span>
        )}
      </div>
      <ImageLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        src={productImage(product.image)}
        alt={product.name}
      />
    </button>
  );
}
