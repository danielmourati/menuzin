import { isFlavorGroup } from "@/lib/receipt-item-details";
import { CashChangeBadge } from "@/components/orders/CashChangeBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

// separator removido — footer compacto usa gap em vez de divisor
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { brl, modeLabel, formatDateTime, whatsappOrderMessage, nextStatuses } from "@/lib/format";
import { formatScheduledShort } from "@/lib/scheduling";
import type { Order } from "@/lib/domain-types";
import { parseAddonLabel } from "@/lib/product-selection";
import { whatsappLink } from "@/lib/whatsapp";
import { OrderStatusBadge, PaymentStatusBadge } from "./OrderStatusBadge";
import { OrderStatusTimeline } from "./OrderStatusTimeline";
import { OrderStatusActions } from "./OrderStatusActions";
import { WhatsAppOrderActions } from "./WhatsAppOrderActions";
import { PrintOrderButton } from "./PrintOrderButton";
import { PrintKitchenButton } from "./PrintKitchenButton";
import { MapPin, Phone, Clipboard, Check, Utensils, Calendar, MessageCircle, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { getMyTenant } from "@/lib/tenants.functions";
import { ChangePaymentDialog } from "./ChangePaymentDialog";
import { EditOrderDialog } from "./EditOrderDialog";
import { useAuth } from "@/lib/auth-context";

interface OrderDetailsDrawerProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onAccept: () => void;
  onCancel: () => void;
  onUpdateStatus: (status: any) => void;
  storeName?: string;
}

export function OrderDetailsDrawer({
  order,
  isOpen,
  onClose,
  onCancel,
  onUpdateStatus,
  storeName = "Burger Prime",
}: OrderDetailsDrawerProps) {
  const { data: tenantData } = useQuery({ queryKey: ["my-tenant"], queryFn: () => getMyTenant(), staleTime: 60_000 });
  const paperWidth = ((tenantData?.tenant as { pos_paper_width?: string } | null)?.pos_paper_width === "55mm" ? "55mm" : "80mm") as "55mm" | "80mm";
  const [copied, setCopied] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const { roles } = useAuth();
  const canEdit = roles.some((r) => r === "owner" || r === "admin" || r === "platform_admin");
  const ps = (tenantData as { paymentSettings?: { cash_accepts_100?: boolean; cash_accepts_200?: boolean } } | undefined)?.paymentSettings;
  const billRules = { accepts100: ps?.cash_accepts_100 ?? true, accepts200: ps?.cash_accepts_200 ?? true };

  if (!order) return null;

  const handleCopySummary = () => {
    const lines = [
      `*Pedido #${order.number} — ${modeLabel[order.mode].toUpperCase()}*`,
      `Cliente: ${order.customerName}`,
      `WhatsApp: ${order.whatsapp}`,
    ];
    if (order.scheduledFor) lines.push(`Agendado para: ${formatScheduledShort(order.scheduledFor)}`);

    if (order.mode === "entrega" && order.address) {
      lines.push(`Endereço: ${order.address.street}, ${order.address.number} — ${order.address.neighborhood}`);
      if (order.address.complement) lines.push(`Compl: ${order.address.complement}`);
      if (order.address.reference) lines.push(`Ref: ${order.address.reference}`);
    } else if (order.mode === "consumo_local" && order.table) {
      lines.push(`Local: ${order.table}`);
    }
    if ((order.mode === "retirada" || order.mode === "consumo_local") && order.pickupLocation?.name) {
      lines.push(`Unidade: ${order.pickupLocation.name}${order.pickupLocation.address ? ` — ${order.pickupLocation.address}` : ""}`);
    }

    lines.push("", "*Itens:*");
    order.items.forEach((item) => {
      lines.push(`• ${item.qty}x ${item.name} (${brl(item.unitPrice)})`);
      const sizes: string[] = [];
      const flavors: string[] = [];
      const groups: Record<string, string[]> = {};
      const extras: string[] = [];
      for (const a of item.addons ?? []) {
        const p = parseAddonLabel(a.name);
        const suffix = Number(a.price) > 0 ? ` (+${brl(a.price)})` : "";
        if (p.kind === "size") sizes.push(p.label);
        else if (p.kind === "flavor") flavors.push(p.label);
        else if (p.kind === "group" && isFlavorGroup(p.groupName)) flavors.push(p.label + suffix);
        else if (p.kind === "group" && p.groupName) (groups[p.groupName] ||= []).push(p.label + suffix);
        else extras.push(p.label + suffix);
      }
      if (sizes.length) lines.push(`   Tamanho: ${sizes.join(", ")}`);
      if (flavors.length) lines.push(`   Sabores: ${flavors.join(" + ")}`);
      for (const [g, opts] of Object.entries(groups)) lines.push(`   ${g}: ${opts.join(", ")}`);
      if (extras.length) lines.push(`   Adicionais: ${extras.join(", ")}`);
      if (item.note) lines.push(`   Obs: ${item.note}`);
    });

    lines.push("");
    if (order.note) { lines.push(`Observação geral: ${order.note}`); lines.push(""); }
    lines.push(`Subtotal: ${brl(order.subtotal)}`);
    if (order.deliveryFee > 0) lines.push(`Taxa de Entrega: ${brl(order.deliveryFee)}`);
    lines.push(`*Total: ${brl(order.total)}*`);
    lines.push(`Forma de Pagamento: ${order.payment} (${order.paymentStatus === "approved" ? "Aprovado" : order.paymentStatus === "rejected" ? "Recusado (sem cobrança)" : "Pendente/Manual"})`);

    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopied(true);
      toast.success("Resumo do pedido copiado!");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const getMapLink = () => {
    if (!order.address) return "";
    if (order.address.lat && order.address.lng) return `https://www.google.com/maps?q=${order.address.lat},${order.address.lng}`;
    const query = encodeURIComponent(`${order.address.street}, ${order.address.number}, ${order.address.neighborhood}`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-[calc(100%-2rem)] p-0 flex flex-col h-[92dvh] md:h-auto md:max-h-[92dvh] gap-0 overscroll-contain">
        <DialogHeader className="p-5 border-b shrink-0 pr-12">
          <DialogTitle className="text-xl font-bold">Pedido #{order.number}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2 mt-1">
            <Badge variant="secondary" className="font-semibold">{modeLabel[order.mode]}</Badge>
            {(order.mode === "retirada" || order.mode === "consumo_local") && order.pickupLocation?.name && (
              <Badge className="font-bold bg-primary text-primary-foreground uppercase tracking-wide">
                Unidade: {order.pickupLocation.name}
              </Badge>
            )}
            {order.scheduledFor && <Badge className="font-semibold">Agendado {formatScheduledShort(order.scheduledFor)}</Badge>}
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            <Button variant="outline" size="sm" onClick={handleCopySummary} className="h-7 text-xs gap-1.5 ml-auto">
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Clipboard className="h-3.5 w-3.5" />}
              {copied ? "Copiado!" : "Copiar Resumo"}
            </Button>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <div className="flex flex-col gap-4 p-5 pb-2">
            {/* Linha do tempo — topo, full width, sempre visível */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Linha do tempo</h3>
              <div className="bg-muted/30 border rounded-lg p-3 sm:p-4">
                <OrderStatusTimeline order={order} orientation="horizontal" audience="admin" />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
            {/* Itens do pedido — esquerda */}
            <div className="flex flex-col">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Itens do pedido</h3>
              <div className="border rounded-lg overflow-hidden divide-y bg-card">
                {order.items.map((item, idx) => (
                  <div key={idx} className="p-3 text-sm">
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-semibold text-foreground">{item.qty}x {item.name}</span>
                      <span className="font-semibold shrink-0 text-primary">{brl(item.unitPrice * item.qty)}</span>
                    </div>
                    {item.addons && item.addons.length > 0 && (
                      <div className="pl-3 mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                        {item.addons.map((add) => {
                          const p = parseAddonLabel(add.name);
                          const prefix = p.kind === "size" ? "Tamanho:" : p.kind === "flavor" ? "Sabor:" : p.kind === "group" ? (isFlavorGroup(p.groupName) ? "Sabor:" : `${p.groupName}:`) : "+";
                          return (
                            <div key={add.id} className="flex justify-between">
                              <span>{prefix} {p.label}</span>
                              {Number(add.price) > 0 && <span>{brl(add.price)}</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {item.note && <p className="mt-1.5 pl-3 border-l-2 border-l-warning text-xs text-foreground/70 italic">Obs: {item.note}</p>}
                  </div>
                ))}
              </div>

              {order.note && (
                <div className="mt-3">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Observações gerais</h3>
                  <p className="text-sm border border-border border-l-2 border-l-warning rounded-lg bg-muted/40 p-3 italic text-foreground/80">
                    "{order.note}"
                  </p>
                </div>
              )}

              {/* Valores */}
              <div className="mt-3">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Valores e pagamento</h3>
                <div className="bg-muted/10 border rounded-lg p-4 text-sm space-y-2">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{brl(order.subtotal)}</span></div>
                  {order.deliveryFee > 0 && (
                    <div className="flex justify-between"><span className="text-muted-foreground">Taxa de Entrega</span><span>{brl(order.deliveryFee)}</span></div>
                  )}
                  <div className="flex justify-between font-bold text-base border-t pt-2">
                    <span>Total</span>
                    <span className="text-primary">{brl(order.total)}</span>
                  </div>
                  <div className="border-t border-dashed pt-3 mt-2 space-y-1.5 text-xs text-muted-foreground">
                    <div className="flex justify-between"><span>Método</span><span className="font-semibold text-foreground uppercase">{order.payment}</span></div>
                    <div className="flex justify-between">
                      <span>Status do Pagamento</span>
                      <span className={`font-semibold ${order.paymentStatus === "rejected" ? "text-destructive" : "text-foreground"}`}>
                        {order.paymentStatus === "approved"
                          ? "PAGO"
                          : order.paymentStatus === "rejected"
                            ? "RECUSADO (SEM COBRANÇA)"
                            : order.paymentStatus === "pending"
                              ? "AGUARDANDO PAGAMENTO"
                              : "PAGAR NA ENTREGA"}
                      </span>
                    </div>
                    <CashChangeBadge order={order} />
                    {(order.amountDueOnDelivery ?? 0) > 0 && (
                      <div className="flex justify-between font-semibold text-foreground"><span>Cobrar na entrega (diferença)</span><span>{brl(order.amountDueOnDelivery!)}</span></div>
                    )}
                    {order.status !== "cancelado" && order.paymentStatus !== "approved" && (
                      <Button size="sm" variant="outline" className="mt-2 h-8 w-full text-xs" onClick={() => setPayOpen(true)}>
                        Alterar forma de pagamento
                      </Button>
                    )}
                    {order.paymentStatus === "approved" && (
                      <p className="pt-1 text-[11px]">Pago — forma de pagamento não pode ser alterada.</p>
                    )}
                  </div>
                  <ChangePaymentDialog open={payOpen} onOpenChange={setPayOpen} orderId={order.id} total={order.total} rules={billRules} />
                </div>
              </div>
            </div>

            {/* Cliente — direita */}
            <div className="flex flex-col">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Cliente</h3>
              <div className="space-y-3 bg-muted/20 border rounded-lg p-4 text-sm">
                <div className="font-medium text-foreground text-base">{order.customerName}</div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-4 w-4 shrink-0 text-success" />
                  <a href={`tel:${order.whatsapp}`} className="hover:underline text-foreground flex-1">{order.whatsapp}</a>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const msg = whatsappOrderMessage("conversa", {
                        cliente: order.customerName,
                        numero: order.number,
                        loja: storeName,
                      });
                      window.open(whatsappLink(order.whatsapp, msg), "_blank", "noreferrer");
                    }}
                    className="h-7 px-2 gap-1.5 border-success/30 text-success hover:bg-success/10 hover:text-success font-medium"
                    title="Iniciar conversa no WhatsApp"
                    aria-label="Conversar no WhatsApp"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-success" />
                    Conversar
                  </Button>
                </div>

                {order.mode === "entrega" && order.address && (
                  <div className="flex items-start gap-2 text-muted-foreground pt-2 border-t border-dashed">
                    <MapPin className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                    <div className="flex-1">
                      <a href={getMapLink()} target="_blank" rel="noreferrer" className="text-foreground hover:underline font-medium block">
                        {order.address.street}, {order.address.number}
                      </a>
                      <span>
                        {order.address.neighborhood}
                        {order.address.complement ? ` — ${order.address.complement}` : ""}
                      </span>
                      {order.address.reference && <p className="text-xs text-muted-foreground mt-1">Ref: {order.address.reference}</p>}
                      {order.address.lat && order.address.lng && (
                        <a href={getMapLink()} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                          <MapPin className="h-3 w-3" /> Localização exata enviada pelo cliente (GPS)
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {(order.mode === "retirada" || order.mode === "consumo_local") && order.pickupLocation?.name && (
                  <div className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/10 p-2.5 text-primary">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-bold text-xs uppercase tracking-wide">
                        {order.mode === "retirada" ? "Retirar na unidade" : "Consumo na unidade"}: {order.pickupLocation.name}
                      </p>
                      {order.pickupLocation.address && (
                        <p className="text-xs text-foreground/90 mt-0.5">{order.pickupLocation.address}</p>
                      )}
                      {order.pickupLocation.reference && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">Ref: {order.pickupLocation.reference}</p>
                      )}
                    </div>
                  </div>
                )}

                {order.mode === "consumo_local" && order.table && (
                  <div className="flex items-center gap-2 text-primary pt-2 border-t border-dashed font-semibold">
                    <Utensils className="h-4 w-4 shrink-0" />
                    <span>Consumir no local: {order.table}</span>
                  </div>
                )}

                {order.driverName && (
                  <div className="flex items-center gap-2 text-muted-foreground pt-2 border-t border-dashed">
                    <Truck className="h-4 w-4 shrink-0 text-blue-500" />
                    <span>Entregador: <strong className="text-foreground font-semibold">{order.driverName}</strong></span>
                  </div>
                )}

                <div className="flex items-center gap-2 text-muted-foreground pt-2 border-t border-dashed">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span>Enviado às {formatDateTime(order.createdAt)}</span>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>

        {/* FOOTER — hierarquia: secundárias à esquerda, primárias à direita */}
        <div className="p-3 bg-muted/30 border-t shrink-0 flex flex-wrap items-center gap-2">
          <Button variant="ghost" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            Fechar
          </Button>
          <PrintOrderButton order={order} paperWidth={paperWidth} />
          {canEdit && !["cancelado", "finalizado"].includes(order.status) && (
            <Button variant="outline" onClick={() => setEditOpen(true)}>Editar pedido</Button>
          )}
          {editOpen && <EditOrderDialog open={editOpen} onOpenChange={setEditOpen} order={order} rules={billRules} />}
          {order.status === "preparo" && (
            <PrintKitchenButton order={order} label="Reimprimir cozinha" />
          )}
          {order.status !== "preparo" && (
            <WhatsAppOrderActions order={order} storeName={storeName} />
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {order.paymentStatus === "rejected" &&
              !["finalizado", "cancelado"].includes(order.status) &&
              !nextStatuses(order.mode, order.status).includes("finalizado") && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => onUpdateStatus("finalizado")}
                  className="font-semibold"
                >
                  Finalizar (Recusado)
                </Button>
              )}
            <OrderStatusActions order={order} onUpdateStatus={onUpdateStatus} onCancel={onCancel} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
