import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { tryResolveEffectiveTenantId } from "@/lib/active-tenant.server";

const Input = z.object({
  from: z.string().min(8).max(40), // ISO date
  to: z.string().min(8).max(40),
});

export type DetailedOrderReportItem = {
  id: string;
  number: number;
  createdAt: string;
  customerName: string;
  whatsapp: string;
  mode: string;
  status: string;
  paymentStatus?: string;
  paymentLabel: string;
  total: number;
  itemsSummary?: string;
};

export type BasicReports = {
  totalSales: number;
  ordersCount: number;
  averageTicket: number;
  topProducts: { name: string; qty: number; revenue: number }[];
  ordersByStatus: { status: string; count: number }[];
  paymentMethods: { method: string; count: number; total: number }[];
  ordersByType: { mode: string; count: number; total: number }[];
  detailedOrders: DetailedOrderReportItem[];
};

export const getBasicReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data, context }): Promise<BasicReports> => {
    const { supabase, userId } = context;
    const resolved = await tryResolveEffectiveTenantId(supabase, userId);
    const tenantId = resolved?.tenantId;
    const empty: BasicReports = {
      totalSales: 0,
      ordersCount: 0,
      averageTicket: 0,
      topProducts: [],
      ordersByStatus: [],
      paymentMethods: [],
      ordersByType: [],
      detailedOrders: [],
    };
    if (!tenantId) return empty;

    const fromISO = new Date(data.from).toISOString();
    // inclusive end of day
    const toDate = new Date(data.to);
    toDate.setHours(23, 59, 59, 999);
    const toISO = toDate.toISOString();

    const { data: orders, error } = await supabaseAdmin
      .from("orders")
      .select("id, number, mode, status, payment_status, total, payment_label, customer_name, whatsapp, created_at")
      .eq("tenant_id", tenantId)
      .gte("created_at", fromISO)
      .lte("created_at", toISO)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const list = orders ?? [];
    const billable = list.filter((o) => o.status !== "cancelado" && o.payment_status !== "rejected");

    const totalSales = billable.reduce((s, o) => s + Number(o.total ?? 0), 0);
    const ordersCount = billable.length;
    const averageTicket = billable.length > 0 ? totalSales / billable.length : 0;

    const byStatus = new Map<string, number>();
    for (const o of list) {
      byStatus.set(o.status as string, (byStatus.get(o.status as string) ?? 0) + 1);
    }

    const byMode = new Map<string, { count: number; total: number }>();
    for (const o of billable) {
      const k = o.mode as string;
      const cur = byMode.get(k) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(o.total ?? 0);
      byMode.set(k, cur);
    }

    const byPay = new Map<string, { count: number; total: number }>();
    for (const o of billable) {
      const k = ((o.payment_label as string) || "Não informado").trim() || "Não informado";
      const cur = byPay.get(k) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(o.total ?? 0);
      byPay.set(k, cur);
    }

    let topProducts: BasicReports["topProducts"] = [];
    const itemsByOrder = new Map<string, string[]>();
    const ids = list.map((o) => o.id as string);
    const billableIds = new Set(billable.map((o) => o.id as string));

    if (ids.length) {
      const { data: items } = await supabaseAdmin
        .from("order_items")
        .select("order_id, name_snapshot, qty, unit_price")
        .in("order_id", ids);

      const acc = new Map<string, { qty: number; revenue: number }>();
      for (const it of items ?? []) {
        const orderId = it.order_id as string;
        const name = (it.name_snapshot as string) || "Item";
        const qty = Number(it.qty ?? 0);
        const rev = qty * Number(it.unit_price ?? 0);

        // Top products accumulation (somente pedidos faturáveis)
        if (billableIds.has(orderId)) {
          const cur = acc.get(name) ?? { qty: 0, revenue: 0 };
          cur.qty += qty;
          cur.revenue += rev;
          acc.set(name, cur);
        }

        // Items summary per order
        const existingSummary = itemsByOrder.get(orderId) ?? [];
        existingSummary.push(`${qty}x ${name}`);
        itemsByOrder.set(orderId, existingSummary);
      }

      topProducts = Array.from(acc.entries())
        .map(([name, v]) => ({ name, qty: v.qty, revenue: v.revenue }))
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 10);
    }

    const detailedOrders: DetailedOrderReportItem[] = list.map((o) => ({
      id: o.id as string,
      number: Number(o.number ?? 0),
      createdAt: o.created_at as string,
      customerName: (o.customer_name as string) || "Cliente Não Identificado",
      whatsapp: (o.whatsapp as string) || "",
      mode: (o.mode as string) || "entrega",
      status: (o.status as string) || "novo",
      paymentStatus: (o.payment_status as string) || "manual",
      paymentLabel: ((o.payment_label as string) || "Não informado").trim() || "Não informado",
      total: Number(o.total ?? 0),
      itemsSummary: itemsByOrder.get(o.id as string)?.join(", ") || "",
    }));

    return {
      totalSales,
      ordersCount,
      averageTicket,
      topProducts,
      ordersByStatus: Array.from(byStatus.entries())
        .map(([status, count]) => ({ status, count }))
        .sort((a, b) => b.count - a.count),
      paymentMethods: Array.from(byPay.entries())
        .map(([method, v]) => ({ method, count: v.count, total: v.total }))
        .sort((a, b) => b.count - a.count),
      ordersByType: Array.from(byMode.entries())
        .map(([mode, v]) => ({ mode, count: v.count, total: v.total }))
        .sort((a, b) => b.count - a.count),
      detailedOrders,
    };
  });
