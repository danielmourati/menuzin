import { Badge } from "@/components/ui/badge";
import { Plus, ChevronRight, Flame } from "lucide-react";
import { brl } from "@/lib/format";
import type { Product } from "@/lib/domain-types";
import { productImage, isDefaultProductImage } from "@/lib/product-image";
import { ImageWithSkeleton } from "@/components/ui/image-with-skeleton";

export function FeaturedScroller({
  products,
  onSelect,
  title = "Destaques",
  viewAllHref,
  showFlameIcon = false,
}: {
  products: Product[];
  onSelect: (p: Product) => void;
  title?: string;
  viewAllHref?: string;
  showFlameIcon?: boolean;
}) {
  if (products.length === 0) return null;

  return (
    <section className="mt-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-lg font-bold">
          {showFlameIcon && <Flame className="h-5 w-5 fill-orange-500 text-orange-500" />}
          {title}
        </h2>
        {viewAllHref && (
          <a
            href={viewAllHref}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-muted-foreground hover:text-primary"
          >
            Ver todos <ChevronRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      <div className="-mx-4 overflow-x-auto px-4 scrollbar-hide">
        <div className="flex snap-x snap-mandatory gap-3 pb-2">
          {products.map((p) => {
            const unavailable = !p.available;
            return (
              <button
                key={p.id}
                onClick={() => !unavailable && onSelect(p)}
                disabled={unavailable}
                className="group relative flex w-[180px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-[var(--shadow-soft)] transition hover:border-primary/40 hover:shadow-md disabled:opacity-60"
              >
                <div className="relative aspect-[10/9] w-full overflow-hidden bg-muted">
                  {p.bestseller && (
                    <span
                      title="Mais vendido"
                      aria-label="Mais vendido"
                      className="pointer-events-none absolute right-2 top-2 z-10 grid h-6 w-6 place-items-center rounded-full bg-background/95 text-orange-500 shadow-sm ring-1 ring-orange-500/20"
                    >
                      <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
                    </span>
                  )}
                  <ImageWithSkeleton
                    src={productImage(p.image)}
                    alt={p.name}
                    containerClassName="h-full w-full"
                    className={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
                      isDefaultProductImage(p.image) ? "object-contain p-5" : "object-cover"
                    }`}
                    loading="lazy"
                    decoding="async"
                  />
                  {unavailable && (
                    <div className="absolute inset-0 z-10 grid place-items-center bg-background/60">
                      <Badge variant="secondary">Indisponível</Badge>
                    </div>
                  )}
                </div>
                <div className="relative flex flex-1 flex-col p-2.5">
                  <h3 className="break-words text-[15px] font-semibold leading-snug">{p.name}</h3>
                  {p.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{p.description}</p>
                  )}
                  <div className="mt-auto pt-1.5 pr-9">
                    {p.promoPrice ? (
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="text-[15px] font-bold text-primary">{brl(p.promoPrice)}</span>
                        <span className="text-xs text-muted-foreground line-through">{brl(p.price)}</span>
                      </div>
                    ) : (
                      <span className="text-[15px] font-bold text-primary">{brl(p.price)}</span>
                    )}
                  </div>
                  {!unavailable && (
                    <span className="absolute bottom-2.5 right-2.5 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition group-hover:scale-110">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
