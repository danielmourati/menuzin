import type { DbOrder, DbOrderItem, DbHistoryRow, OrderStatus as DbOrderStatus } from "./db-types";
import type { Order, OrderItem, OrderStatusHistoryEntry } from "./domain-types";
import { normalizeOrderPickupLocation } from "./pickup-locations";

export function dbHistoryToUi(rows: DbHistoryRow[]): OrderStatusHistoryEntry[] {
  return rows.map((r) => ({
    id: r.id,
    previousStatus: (r.previous_status ?? undefined) as OrderStatusHistoryEntry["previousStatus"],
    newStatus: r.new_status as DbOrderStatus,
    note: r.note ?? undefined,
    changedByName: r.changed_by_name ?? undefined,
    createdAt: r.created_at,
  }));
}

export function dbOrderItemToUi(it: DbOrderItem): OrderItem {
  return {
    productId: it.product_id ?? "",
    name: it.name_snapshot,
    qty: it.qty,
    unitPrice: Number(it.unit_price),
    addons: (it.addons ?? []).map((a, idx) => ({
      id: String(idx), name: a.name, price: Number(a.price),
    })),
    note: it.note ?? undefined,
  };
}

export function dbOrderToUi(o: DbOrder, history: OrderStatusHistoryEntry[] = []): Order {
  return {
    id: o.id,
    number: o.number,
    storeId: o.tenant_id,
    customerName: o.customer_name,
    whatsapp: o.whatsapp,
    mode: o.mode,
    status: o.status,
    paymentStatus: o.payment_status,
    payment: o.payment_label,
    changeFor: o.change_for ?? undefined,
    noChange: !!(o as { no_change?: boolean }).no_change,
    items: o.items.map(dbOrderItemToUi),
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.delivery_fee),
    discountAmount: Number(o.discount_amount ?? 0),
    couponCode: o.coupon_code ?? undefined,
    total: Number(o.total),
    address: o.address ?? undefined,
    table: o.table_label ?? undefined,
    pickupLocation: normalizeOrderPickupLocation(o.pickup_location),
    pickupTime: o.pickup_time ?? undefined,
    scheduledFor: o.scheduled_for ?? null,
    source: o.source === "pdv" ? "pdv" : o.source === "ai_agent" ? "ai_agent" : "storefront",
    note: o.note ?? undefined,
    createdAt: o.created_at,
    acceptedAt: o.accepted_at ?? undefined,
    cancelledAt: o.cancelled_at ?? undefined,
    cancelReason: o.cancel_reason ?? undefined,
    completedAt: o.completed_at ?? undefined,
    driverId: o.driver_id ?? undefined,
    driverName: o.driver_name ?? undefined,
    editedAt: o.edited_at ?? null,
    amountDueOnDelivery: Number(o.amount_due_on_delivery ?? 0),
    statusHistory: history.length > 0 ? history : [{
      id: `init_${o.id}`,
      newStatus: "novo",
      note: "Pedido criado.",
      createdAt: o.created_at,
    }],
  };
}
