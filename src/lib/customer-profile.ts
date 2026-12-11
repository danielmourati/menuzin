// Universal (cross-tenant) customer profile cache.
// Source of truth is the backend keyed by phone; this is only convenience/cache.
import { useSyncExternalStore } from "react";

export type StoredAddress = {
  cep?: string | null;
  street?: string | null;
  number?: string | null;
  neighborhood?: string | null;
  complement?: string | null;
  reference?: string | null;
  city?: string | null;
  state?: string | null;
  zoneId?: string | null;
};

export type LocalRecentOrderItem = {
  product_id: string | null;
  name_snapshot: string;
  qty: number;
  unit_price: number;
  addons: { name: string; price: number }[];
  note: string | null;
};

export type LocalRecentOrder = {
  id: string;
  number: number;
  tenant_slug: string;
  status: string;
  mode: "entrega" | "retirada" | "consumo_local";
  payment_label: string;
  pickup_location?: { id?: string; name: string; address: string; reference?: string | null } | null;
  total: number;
  created_at: string;
  items: LocalRecentOrderItem[];
};

export type CustomerProfile = {
  id?: string | null;
  phone: string;
  token?: string | null;
  name?: string | null;
  email?: string | null;
  cpf?: string | null;
  birthdate?: string | null;
  cepAsked?: boolean;
  cep?: string | null;
  city?: string | null;
  uf?: string | null;
  neighborhood?: string | null;
  address?: StoredAddress | null;
  ordersCount?: number;
  updatedAt?: string;
  favoriteStores?: { slug: string; name: string; logoUrl?: string | null }[];
  activeCoupons?: Record<string, string>;
  recentOrders?: LocalRecentOrder[];
};

const KEY = "menuzin:customer:v1";
const listeners = new Set<() => void>();
let cached: CustomerProfile | null | undefined;

function emit() {
  cached = undefined;
  listeners.forEach((l) => l());
}

export function readCustomerProfile(): CustomerProfile | null {
  if (typeof window === "undefined") return null;
  if (cached !== undefined) return cached;
  try {
    const raw = window.localStorage.getItem(KEY);
    cached = raw ? (JSON.parse(raw) as CustomerProfile) : null;
  } catch {
    cached = null;
  }
  return cached;
}

function mergeAddress(prev: StoredAddress | null | undefined, patch: StoredAddress | null | undefined): StoredAddress | null {
  if (!patch) return prev ?? null;
  const merged: StoredAddress = {
    cep: patch.cep ?? prev?.cep ?? null,
    street: patch.street ?? prev?.street ?? null,
    number: patch.number ?? prev?.number ?? null,
    neighborhood: patch.neighborhood ?? prev?.neighborhood ?? null,
    complement: patch.complement !== undefined ? patch.complement : (prev?.complement ?? null),
    reference: patch.reference !== undefined ? patch.reference : (prev?.reference ?? null),
    city: patch.city ?? prev?.city ?? null,
    state: patch.state ?? prev?.state ?? null,
    zoneId: patch.zoneId !== undefined ? patch.zoneId : (prev?.zoneId ?? null),
  };
  return merged;
}

export function writeCustomerProfile(patch: Partial<CustomerProfile>) {
  if (typeof window === "undefined") return;
  const prev = readCustomerProfile();
  const next: CustomerProfile = {
    ...(prev ?? { phone: "" }),
    ...patch,
    phone: patch.phone?.trim() ? patch.phone : (prev?.phone ?? ""),
    name: patch.name?.trim() ? patch.name : (prev?.name ?? null),
    email: patch.email?.trim() ? patch.email : (prev?.email ?? null),
    cpf: patch.cpf?.trim() ? patch.cpf : (prev?.cpf ?? null),
    cep: patch.cep?.trim() ? patch.cep : (prev?.cep ?? null),
    city: patch.city?.trim() ? patch.city : (prev?.city ?? null),
    uf: patch.uf?.trim() ? patch.uf : (prev?.uf ?? null),
    neighborhood: patch.neighborhood?.trim() ? patch.neighborhood : (prev?.neighborhood ?? null),
    address: mergeAddress(prev?.address, patch.address),
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
  emit();
}

export function rememberRecentOrder(order: LocalRecentOrder) {
  if (typeof window === "undefined") return;
  const prev = readCustomerProfile();
  const list = (prev?.recentOrders ?? []).filter((o) => o.id !== order.id);
  writeCustomerProfile({ recentOrders: [order, ...list].slice(0, 15) });
}

export function clearCustomerProfile() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** SSR-safe reactive read of the local profile. */
export function useCustomerProfile(): CustomerProfile | null {
  return useSyncExternalStore(subscribe, readCustomerProfile, () => null);
}

export const markCepAsked = () => writeCustomerProfile({ cepAsked: true });

export const hasSavedProfile = (p: CustomerProfile | null) => !!p?.phone && !!p?.name;
