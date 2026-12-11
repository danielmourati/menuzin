import type { CartItem, CartSelectedGroupOption } from "./cart-context";
import type { Product, ProductAddon, ProductFlavor, ProductSize } from "./domain-types";
import type { LocalRecentOrderItem } from "./customer-profile";
import { parseAddonLabel } from "./product-selection";

const norm = (s: string) =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export type RepeatOrderBuildResult = {
  items: Omit<CartItem, "uid">[];
  unavailableNames: string[];
};

/**
 * Reconstrói itens de um pedido recente contra o catálogo ATUAL da loja,
 * garantindo preços e disponibilidade atualizados.
 */
export function buildRepeatCartItems(
  orderItems: LocalRecentOrderItem[],
  catalogProducts: Product[],
): RepeatOrderBuildResult {
  const available = catalogProducts.filter((p) => p.available);
  const byId = new Map(available.map((p) => [p.id, p]));
  const byName = new Map(available.map((p) => [norm(p.name), p]));

  const items: Omit<CartItem, "uid">[] = [];
  const unavailableNames: string[] = [];

  for (const raw of orderItems) {
    // Ignora brindes automáticos (serão recalculados pelo carrinho se aplicável)
    if (raw.note === "🎁 Brinde") continue;

    const product =
      (raw.product_id ? byId.get(raw.product_id) : undefined) ??
      byName.get(norm(raw.name_snapshot));

    if (!product) {
      unavailableNames.push(raw.name_snapshot);
      continue;
    }

    let matchedSize: ProductSize | undefined;
    const matchedFlavors: ProductFlavor[] = [];
    const matchedGroupOptions: CartSelectedGroupOption[] = [];
    const matchedAddons: ProductAddon[] = [];

    for (const a of raw.addons ?? []) {
      const parsed = parseAddonLabel(a.name);
      if (parsed.kind === "size" && product.sizes?.length) {
        const s = product.sizes.find((x) => norm(x.name) === norm(parsed.label));
        if (s) matchedSize = s;
      } else if (parsed.kind === "flavor" && product.flavors?.length) {
        const f = product.flavors.find((x) => x.available && norm(x.name) === norm(parsed.label));
        if (f) matchedFlavors.push(f);
      } else if (parsed.kind === "group" && parsed.groupName && product.addonGroups?.length) {
        const grp = product.addonGroups.find((g) => norm(g.name) === norm(parsed.groupName!));
        const opt = grp?.options.find((o) => norm(o.name) === norm(parsed.label));
        if (grp && opt) {
          matchedGroupOptions.push({ ...opt, groupName: grp.name });
        }
      } else if (product.addons?.length) {
        const legacy = product.addons.find((x) => norm(x.name) === norm(parsed.label));
        if (legacy) matchedAddons.push(legacy);
      }
    }

    // Se o produto exige tamanho e não conseguimos mapear nenhum, escolhe o primeiro tamanho disponível
    if (!matchedSize && product.sizes?.length === 1) {
      matchedSize = product.sizes[0];
    }

    const basePrice = matchedSize ? matchedSize.price : undefined;

    items.push({
      product,
      qty: Math.max(1, Math.min(99, Number(raw.qty) || 1)),
      addons: matchedAddons,
      size: matchedSize,
      flavors: matchedFlavors.length > 0 ? matchedFlavors : undefined,
      groupOptions: matchedGroupOptions.length > 0 ? matchedGroupOptions : undefined,
      basePrice,
      note: raw.note ?? undefined,
    });
  }

  return { items, unavailableNames };
}
