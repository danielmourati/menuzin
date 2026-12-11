import type { OrderPickupLocation, PickupLocation } from "./domain-types";

/** Normaliza e retorna somente as unidades ativas com nome e endereço preenchidos. */
export function normalizePickupLocations(raw: unknown): PickupLocation[] {
  if (!Array.isArray(raw)) return [];
  const out: PickupLocation[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const id = typeof o.id === "string" && o.id.trim() ? o.id.trim() : "";
    const name = typeof o.name === "string" ? o.name.trim() : "";
    const address = typeof o.address === "string" ? o.address.trim() : "";
    if (!id || !name || !address) continue;
    out.push({
      id,
      name,
      address,
      reference: typeof o.reference === "string" && o.reference.trim() ? o.reference.trim() : null,
      active: o.active !== false,
    });
  }
  return out;
}

export function getActivePickupLocations(raw: unknown): PickupLocation[] {
  return normalizePickupLocations(raw).filter((l) => l.active);
}

export function normalizeOrderPickupLocation(raw: unknown): OrderPickupLocation | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name.trim() : "";
  const address = typeof o.address === "string" ? o.address.trim() : "";
  if (!name) return null;
  return {
    id: typeof o.id === "string" && o.id.trim() ? o.id.trim() : undefined,
    name,
    address,
    reference: typeof o.reference === "string" && o.reference.trim() ? o.reference.trim() : null,
  };
}
