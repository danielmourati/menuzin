// Tipos de domínio compartilhados entre UI, server functions e adapters.

export type ProductAddon = { id: string; name: string; price: number };

export type ProductSize = { id: string; name: string; price: number; sortOrder: number; categorySizeId?: string | null; fractionPrices?: Record<string, number> | null };

export type ProductFlavor = {
  id: string;
  name: string;
  description: string;
  priceDelta: number;
  available: boolean;
  sortOrder: number;
};

export type AddonOption = { id: string; name: string; price: number; sortOrder: number };

export type AddonGroupKind = "adicional" | "observacao";

export type AddonGroup = {
  id: string;
  name: string;
  description?: string;
  kind: AddonGroupKind;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: AddonOption[];
};

export type Product = {
  id: string;
  name: string;
  slug?: string | null;
  category: string;
  categoryId?: string | null;
  categoryKind?: "standard" | "pizza" | "oferta";
  sortOrder?: number;
  description: string;
  price: number;
  promoPrice?: number;
  image: string;
  available: boolean;
  featured: boolean;
  bestseller?: boolean;
  prepTime?: string;
  type: "standard" | "pizza";
  maxFlavors?: number;
  allowObservations: boolean;
  listedAsFlavor?: boolean | null;
  freeGiftKind?: "crust" | "product" | null;
  freeGiftRefId?: string | null;
  freeCrustMode?: "none" | "fixed" | "customer_choice";
  // Oferta do Dia
  offerOriginalPrice?: number | null;
  offerFixedSizeId?: string | null;
  offerFixedCrustId?: string | null;
  offerIncludedProductId?: string | null;
  offerFixedFlavorIds?: string[];
  offerPieces?: number | null;
  offerMaxFlavors?: number | null;
  addons?: ProductAddon[];
  sizes?: ProductSize[];
  flavors?: ProductFlavor[];
  addonGroups?: AddonGroup[];
};

export type Category = {
  id: string;
  name: string;
  description?: string;
  order: number;
  active: boolean;
  kind?: "standard" | "pizza" | "oferta";
};

export type PizzaExtra = { id: string; name: string; extraPrice: number };


export type OrderStatus =
  | "novo"
  | "aceito"
  | "preparo"
  | "saiu_entrega"
  | "pronto_retirada"
  | "servido"
  | "finalizado"
  | "cancelado";

export type PaymentStatus = "pending" | "approved" | "rejected" | "refunded" | "manual";
export type OrderMode = "entrega" | "retirada" | "consumo_local";

export type OrderItem = {
  productId: string;
  name: string;
  qty: number;
  unitPrice: number;
  addons: ProductAddon[];
  note?: string;
};

export type OrderStatusHistoryEntry = {
  id: string;
  previousStatus?: OrderStatus;
  newStatus: OrderStatus;
  note?: string;
  changedByName?: string;
  createdAt: string;
};

export type Order = {
  id: string;
  number: number;
  storeId: string;
  customerName: string;
  whatsapp: string;
  mode: OrderMode;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  payment: string;
  changeFor?: number;
  noChange?: boolean;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  discountAmount?: number;
  couponCode?: string | null;
  total: number;
  address?: {
    cep?: string;
    street?: string;
    number?: string;
    neighborhood?: string;
    complement?: string;
    reference?: string;
    /** GPS compartilhado pelo cliente no chat (strings, como vêm do pedido). */
    lat?: string;
    lng?: string;
  };
  table?: string;
  pickupLocation?: OrderPickupLocation | null;
  pickupTime?: string;
  scheduledFor?: string | null;
  /** Origem do pedido: loja online ou PDV (balcão). */
  source?: "storefront" | "pdv" | "ai_agent";
  note?: string;
  createdAt: string;
  acceptedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  completedAt?: string;
  driverId?: string;
  driverName?: string;
  editedAt?: string | null;
  amountDueOnDelivery?: number;
  statusHistory: OrderStatusHistoryEntry[];
};

export type Driver = {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  vehicle?: string;
  active: boolean;
  createdAt: string;
};

export type AdminNotification = {
  id: string;
  storeId: string;
  orderId?: string;
  type: "new_order" | "order_paid" | "order_cancelled" | "payment_rejected" | "order_stale";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

export type PickupLocation = {
  id: string;
  name: string;
  address: string;
  reference?: string | null;
  active: boolean;
};

export type OrderPickupLocation = {
  id?: string;
  name: string;
  address: string;
  reference?: string | null;
};

export type Tenant = {
  id: string;
  slug: string;
  name: string;
  description: string;
  whatsapp: string;
  city: string;
  state: string;
  address: string;
  cep?: string | null;
  addressNumber?: string | null;
  addressReference?: string | null;
  neighborhood?: string | null;
  document?: string | null;
  open: boolean;
  openMode: "auto" | "open" | "closed";
  hoursSchedule: { weekday: number; enabled: boolean; open: string; close: string }[];
  deliveryMode: "none" | "single" | "neighborhood" | "km";
  acceptsDelivery: boolean;
  acceptsTakeout: boolean;
  acceptsDinein: boolean;
  pickupLocations?: PickupLocation[];
  prepTime: string;
  deliveryTime?: string | null;
  takeoutTime?: string | null;
  deliveryTimeMin?: number | null;
  deliveryTimeMax?: number | null;
  takeoutTimeMin?: number | null;
  takeoutTimeMax?: number | null;
  schedulingEnabled?: boolean;
  schedulingSlotMinutes?: number;
  schedulingDaysAhead?: number;
  minOrder: number;
  deliveryFee: number;
  deliveryBaseKm?: number | null;
  deliveryFeePerKm?: number | null;
  deliveryMaxKm?: number | null;
  hours: string;
  logoLetter: string;
  logoUrl?: string;
  coverUrl?: string;
  themeFrom: string;
  themeTo: string;
  plan: string;
  active: boolean;
  social?: { instagram?: string; facebook?: string };
  ratingAvg?: number | null;
  ratingCount?: number;
};

