import { useState, useEffect, useRef, type ReactNode } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { readCustomerProfile, writeCustomerProfile, clearCustomerProfile, rememberRecentOrder } from "@/lib/customer-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidCpf } from "@/lib/order-payment-gate";
import { getMpDeviceId, loadMpSecurityScript } from "@/lib/mp-device";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowLeft,
  ChevronRight,
  Truck,
  Store as StoreIcon,
  Utensils,
  Smartphone,
  DollarSign,
  User,
  Mail,
  Phone,
  MapPin,
  Home,
  Map,
  Ticket,
  Loader2,
  X as XIcon,
  Eraser,
  Clock,
  CreditCard,
  FileText,
} from "lucide-react";
import { useCart, computeUnitPrice, type CartItem } from "@/lib/cart-context";
import { brl } from "@/lib/format";
import { buildWhatsAppLink } from "@/lib/whatsapp-link";
import { useQuery } from "@tanstack/react-query";
import { getTenantBySlug } from "@/lib/catalog.functions";
import { toast } from "sonner";
import {
  getPaymentSettingsBySlug,
  createPixPayment,
  createCardPayment,
} from "@/lib/payment-service";
import type {
  StorePaymentSettingsSafe,
  PaymentMethod,
  PixPaymentData,
  CardPaymentData,
} from "@/lib/payment-types";
import { PaymentMethodSelector } from "@/components/payment/PaymentMethodSelector";
import { CashChangePicker, cashChangeError, type CashChangeValue } from "@/components/payment/CashChangePicker";
import { changeDue } from "@/lib/cash-change";
import { PixCheckout } from "@/components/payment/PixCheckout";
import { CardCheckout } from "@/components/payment/CardCheckout";
import { maskPhone } from "@/lib/masks";
import { validateCoupon, listPublicCoupons, type ValidatedCoupon, type PublicCoupon } from "@/lib/coupons.functions";
import { couponDiscount, couponMissingAmount } from "@/lib/coupon-rules";
import { CartCouponList } from "@/components/storefront/CartCouponList";
import {
  listPublicDeliveryZones,
  resolveDeliveryFee,
  type PublicDeliveryZone,
  type DeliveryFeeResolution,
} from "@/lib/delivery-zones.functions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { lookupByCep } from "@/lib/viacep";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UpsellSuggestions } from "@/components/storefront/UpsellSuggestions";
import type { Tenant, PickupLocation } from "@/lib/domain-types";
import { ScheduleStep } from "@/components/storefront/ScheduleStep";
import { formatScheduledLong } from "@/lib/scheduling";
import { readReceivePref, writeReceivePref } from "@/lib/receive-pref";
import { getActivePickupLocations } from "@/lib/pickup-locations";

type Step =
  | "cart"
  | "mode"
  | "mode-unit"
  | "mode-address"
  | "mode-table"
  | "payment-method"
  | "payment-online-pix"
  | "payment-online-card"
  | "payment-pix"
  | "payment-cash"
  | "customer"
  | "when"
  | "review";

type Mode = "entrega" | "retirada" | "consumo_local";

function getMethodLabel(m: PaymentMethod, currentMode: Mode | null): string {
  if (m === "pix_online") return "Pix Online (Mercado Pago)";
  if (m === "credit_card") return "Cartão de Crédito Online (Mercado Pago)";
  if (m === "debit_card") return "Cartão de Débito Online (Mercado Pago)";
  if (m === "pix_manual") return "Pix Manual (Comprovante)";
  if (m === "cash") return "Dinheiro em Espécie";
  return currentMode === "entrega"
    ? "Cartão na Maquininha (Entrega)"
    : currentMode === "consumo_local"
      ? "Cartão na Maquininha (Local)"
      : "Cartão na Maquininha (Retirada)";
}

export function CartDrawer({
  open,
  onOpenChange,
  tenant: storefrontTenant,
  storeOpen = true,
  onEditItem,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tenant?: Tenant;
  storeOpen?: boolean;
  onEditItem?: (item: CartItem) => void;
}) {
  const { slug } = useParams({ strict: false }) as { slug?: string };
  const effectiveSlug = (storefrontTenant?.slug || slug || "").toLowerCase();
  const navigate = useNavigate();
  const { items, update, remove, subtotal, clear, activeCouponCode, setActiveCouponCode, clearActiveCoupon } = useCart();
  const [step, setStep] = useState<Step>("cart");
  const [history, setHistory] = useState<Step[]>([]);
  const [returnToReview, setReturnToReview] = useState(false);

  // payment settings from DB
  const [settings, setSettings] = useState<StorePaymentSettingsSafe | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [cashChange, setCashChange] = useState<CashChangeValue>({ noChange: false, paid: null });
  const [pixData, setPixData] = useState<PixPaymentData | null>(null);
  const [cardData, setCardData] = useState<CardPaymentData | null>(null);

  // Persisted order (created before online payment, reused in finalize)
  const [dbOrderId, setDbOrderId] = useState<string | null>(null);
  const ensureOrderPromise = useRef<Promise<{ id: string; number: number } | null> | null>(null);
  // Código único por checkout: o servidor usa para nunca criar o mesmo pedido duas vezes.
  const checkoutKeyStorage = `menuzin_checkout_key:${effectiveSlug || "loja"}`;
  const getCheckoutKey = () => {
    try {
      const existing = sessionStorage.getItem(checkoutKeyStorage);
      if (existing) return existing;
      const k = crypto.randomUUID();
      sessionStorage.setItem(checkoutKeyStorage, k);
      return k;
    } catch {
      return crypto.randomUUID();
    }
  };
  const clearCheckoutKey = () => {
    try {
      sessionStorage.removeItem(checkoutKeyStorage);
    } catch {
      /* ignore */
    }
  };
  const [dbOrderNumber, setDbOrderNumber] = useState<number | null>(null);

  // customer
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [doc, setDoc] = useState("");

  // mode
  const [mode, setMode] = useState<Mode | null>(null);
  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  // Bairro só fica travado quando o CEP trouxe o bairro (ele define a taxa).
  const [cepHasNeighborhood, setCepHasNeighborhood] = useState(true);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [complement, setComplement] = useState("");
  const [reference, setReference] = useState("");
  const [table, setTable] = useState("");
  const [pickupLocationId, setPickupLocationId] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [scheduledFor, setScheduledFor] = useState<string | null>(null);

  // payment
  const [paymentWhen, setPaymentWhen] = useState<"agora" | "na_retirada" | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("PIX");
  const [generalNote, setGeneralNote] = useState("");

  // Coupon
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<ValidatedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponHint, setCouponHint] = useState<string | null>(null);

  // Submit + CEP lookup
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);

  // Prefill from the universal customer profile (no account required)
  const [usingSavedProfile, setUsingSavedProfile] = useState(false);
  const didSyncProfileRef = useRef(false);
  useEffect(() => {
    if (!open) {
      didSyncProfileRef.current = false;
      return;
    }
    const applyProfile = (p: ReturnType<typeof readCustomerProfile>) => {
      if (!p) return;
      if (p.phone || p.name || p.address?.street) setUsingSavedProfile(true);
      if (p.name) setName((v) => v || p.name || "");
      if (p.phone) setPhone((v) => v || maskPhone(p.phone));
      if (p.email) setEmail((v) => v || p.email || "");
      if (p.cpf) setDoc((v) => v || p.cpf || "");
      const a = p.address;
      if (a) {
        setCep((v) => v || a.cep || p.cep || "");
        setStreet((v) => v || a.street || "");
        setNumber((v) => v || a.number || "");
        setNeighborhood((v) => v || a.neighborhood || p.neighborhood || "");
        setComplement((v) => v || a.complement || "");
        setReference((v) => v || a.reference || "");
        setCity((v) => v || a.city || p.city || "");
        setState((v) => v || a.state || p.uf || "");
        if (a.zoneId) setSelectedZoneId((v) => v ?? a.zoneId ?? null);
      } else {
        if (p.cep) setCep((v) => v || p.cep || "");
        if (p.neighborhood) setNeighborhood((v) => v || p.neighborhood || "");
        if (p.city) setCity((v) => v || p.city || "");
        if (p.uf) setState((v) => v || p.uf || "");
      }
    };
    const localProfile = readCustomerProfile();
    applyProfile(localProfile);

    // Sincroniza silenciosamente com o servidor quando o aparelho já tem phone + token
    if (localProfile?.phone && localProfile?.token && !didSyncProfileRef.current) {
      didSyncProfileRef.current = true;
      void (async () => {
        try {
          const { getCustomerProfile } = await import("@/lib/customers.functions");
          const res = await getCustomerProfile({
            data: { phone: localProfile.phone, token: localProfile.token! },
          });
          if (res.customer) {
            writeCustomerProfile({
              id: res.customer.id,
              phone: res.customer.phone,
              token: res.customer.token,
              name: res.customer.name,
              email: res.customer.email,
              cep: res.customer.cep,
              city: res.customer.city,
              uf: res.customer.uf,
              neighborhood: res.customer.neighborhood,
              address: res.customer.address ?? undefined,
              ordersCount: res.customer.ordersCount,
            });
            applyProfile(readCustomerProfile());
          }
        } catch {
          /* ignora erro de rede; usa cache local */
        }
      })();
    }
  }, [open]);

  // Preferência escolhida no topo da loja (Entregar / Retirar / Consumir)
  useEffect(() => {
    if (!open || !effectiveSlug) return;
    const pref = readReceivePref(effectiveSlug);
    if (!pref) return;
    setMode((m) => m ?? pref.mode);
    if ((pref.mode === "retirada" || pref.mode === "consumo_local") && pref.pickupLocationId) {
      setPickupLocationId((cur) => cur ?? pref.pickupLocationId ?? null);
    }
    if (pref.mode === "entrega") {
      if (pref.cep) {
        const savedProfile = readCustomerProfile();
        const savedCep = (savedProfile?.address?.cep ?? "").replace(/\D/g, "");
        const prefCep = pref.cep.replace(/\D/g, "");
        const sameCep = savedCep === prefCep;
        setCep((v) => v || pref.cep!);
        if (pref.street) setStreet((v) => v || pref.street!);
        if (pref.neighborhood) setNeighborhood((v) => v || pref.neighborhood!);
        if (pref.city) setCity((v) => v || pref.city!);
        if (pref.state) setState((v) => v || pref.state!);
        if (!sameCep && !savedCep) {
          setNumber((v) => v);
        }
      } else if (pref.neighborhood) {
        setNeighborhood((v) => v || pref.neighborhood!);
      }
      if (pref.zoneId) setSelectedZoneId((v) => v ?? pref.zoneId!);
    }
  }, [open, effectiveSlug]);

  // Se um método foi desligado pela loja, desfaz a escolha antiga
  useEffect(() => {
    if (!settings || !selectedMethod) return;
    const on: Record<string, boolean> = {
      pix_online: settings.mp_connected && settings.pix_enabled,
      credit_card: settings.mp_connected && settings.credit_card_enabled,
      debit_card: settings.mp_connected && settings.debit_card_enabled,
      pix_manual: settings.pix_manual_enabled,
      cash: settings.cash_enabled,
      card_on_delivery: settings.card_on_delivery_enabled,
    };
    if (selectedMethod in on && !on[selectedMethod]) setSelectedMethod(null);
  }, [settings, selectedMethod]);

  useEffect(() => {
    if (selectedMethod === "card_on_delivery") {
      setPaymentMethod(getMethodLabel("card_on_delivery", mode));
    }
  }, [mode, selectedMethod]);

  const forgetSavedProfile = () => {
    clearCustomerProfile();
    setUsingSavedProfile(false);
    setName("");
    setPhone("");
    setEmail("");
    setDoc("");
    setPickupLocationId(null);
    setCep("");
    setStreet("");
    setNumber("");
    setNeighborhood("");
    setComplement("");
    setReference("");
    setCity("");
    setState("");
  };

  // Fetch settings for tenant
  useEffect(() => {
    if (open && effectiveSlug && (step === "cart" || step === "payment-method")) {
      getPaymentSettingsBySlug(effectiveSlug).then((data) => {
        if (data) {
          setSettings(data);
        }
      });
    }
  }, [open, effectiveSlug]);

  const { data: tenantData } = useQuery({
    queryKey: ["public-tenant", effectiveSlug],
    queryFn: () => (effectiveSlug ? getTenantBySlug({ data: { slug: effectiveSlug } }) : Promise.resolve({ tenant: null })),
    enabled: !!effectiveSlug && !storefrontTenant,
    staleTime: 60_000,
  });
  type TenantLike = Partial<Tenant> & {
    accepts_delivery?: boolean | null;
    accepts_takeout?: boolean | null;
    accepts_dinein?: boolean | null;
    pickup_locations?: unknown;
    delivery_mode?: "none" | "single" | "neighborhood" | "km" | null;
  };
  const tenant = (storefrontTenant ?? tenantData?.tenant ?? null) as TenantLike | null;
  const tenantAddress = tenant?.address ?? "";
  const activePickupUnits = getActivePickupLocations(tenant?.pickupLocations ?? tenant?.pickup_locations);
  const selectedPickupUnit =
    activePickupUnits.find((u) => u.id === pickupLocationId) ??
    (activePickupUnits.length === 1 ? activePickupUnits[0] : null);
  const effectivePickupAddress = selectedPickupUnit?.address || tenantAddress;
  const deliveryMode = (tenant?.deliveryMode ?? tenant?.delivery_mode ?? "single") as "none" | "single" | "neighborhood" | "km";
  const rawTenantPlan = (tenant as { plan?: string } | null | undefined)?.plan;
  const tenantPlan = rawTenantPlan === "pro" ? "pro" : "presenca";
  const isPresencaOnly = tenantPlan === "presenca";
  const isPaidPlan = tenantPlan === "pro";
  // Presença ignora flags (loja não configura modalidades) — sempre mostra as 3 opções.
  const acceptsDelivery = isPresencaOnly ? true : (tenant?.acceptsDelivery ?? tenant?.accepts_delivery ?? true);
  const acceptsTakeout = isPresencaOnly ? true : (tenant?.acceptsTakeout ?? tenant?.accepts_takeout ?? true);
  const acceptsDinein = isPresencaOnly ? true : (tenant?.acceptsDinein ?? tenant?.accepts_dinein ?? true);

  const buildWhatsappOrderMessage = () => {
    const lines: string[] = [];
    const modeLabels: Record<string, string> = {
      entrega: "Entrega",
      retirada: "Retirada no balcão",
      consumo_local: "Consumo no local",
    };
    lines.push("Olá! Vim pelo Menuzin e gostaria de fazer o pedido abaixo:");
    lines.push("");
    if (name) lines.push(`*Cliente:* ${name}`);
    if (phone) lines.push(`*WhatsApp:* ${phone}`);
    if (mode) lines.push(`*Modalidade:* ${modeLabels[mode] ?? mode}`);
    if ((mode === "retirada" || mode === "consumo_local") && selectedPickupUnit) {
      lines.push(`*Unidade:* ${selectedPickupUnit.name}${selectedPickupUnit.address ? ` (${selectedPickupUnit.address})` : ""}`);
    }
    if (scheduledFor) lines.push(`*Agendado para:* ${formatScheduledLong(scheduledFor, storefrontTenant?.schedulingSlotMinutes ?? 10)}`);
    lines.push("");
    lines.push("*Itens:*");
    for (const i of items) {
      const unit = computeUnitPrice(i);
      const parts: string[] = [];
      if (i.size) parts.push(i.size.name);
      if (i.flavors?.length) parts.push(i.flavors.map((f) => f.name).join(" + "));
      if (i.groupOptions?.length) parts.push(i.groupOptions.map((o) => o.name).join(", "));
      if (i.addons?.length) parts.push(i.addons.map((a) => a.name).join(", "));
      const detail = parts.length ? ` (${parts.join(" · ")})` : "";
      lines.push(`• ${i.qty}x ${i.product.name}${detail} — ${brl(unit * i.qty)}`);
      if (i.note) lines.push(`  obs: ${i.note}`);
    }
    if (mode === "entrega" && (street || neighborhood || cep)) {
      lines.push("");
      lines.push("*Endereço de entrega:*");
      if (street || number) lines.push(`${street}${number ? ", " + number : ""}`);
      if (neighborhood) lines.push(`Bairro: ${neighborhood}`);
      if (complement) lines.push(`Compl.: ${complement}`);
      if (reference) lines.push(`Ref.: ${reference}`);
      if (cep) lines.push(`CEP: ${cep}`);
    }
    if (mode === "consumo_local" && table) {
      lines.push("");
      lines.push(`*Mesa/Comanda:* ${table}`);
    }
    lines.push("");
    lines.push(`Subtotal: ${brl(subtotal)}`);
    if (discount > 0) {
      lines.push(`Desconto (${appliedCoupon?.code || activeCouponCode || "Cupom"}): - ${brl(discount)}`);
    }
    if (deliveryFee > 0) lines.push(`Taxa de entrega: ${brl(deliveryFee)}`);
    lines.push(`*Total: ${brl(total)}*`);
    if (generalNote) {
      lines.push("");
      lines.push(`Observação: ${generalNote}`);
    }
    lines.push("");
    lines.push("Aguardo confirmação. Obrigado!");
    lines.push("");
    lines.push("[by Menuzin]");
    return lines.join("\n");
  };

  const phoneRaw = () => phone.replace(/\D/g, "");

  const openWhatsappPresenca = () => {
    const phone = (tenant?.whatsapp ?? "").replace(/\D/g, "");
    if (!phone) {
      toast.error("Loja sem WhatsApp cadastrado.");
      return;
    }
    // Persist the visitor profile even on the WhatsApp-only flow (preserva endereço salvo se pedido for retirada/local).
    const digits = phoneRaw();
    const entregaAddress =
      mode === "entrega" && street.trim()
        ? { cep, street, number, neighborhood, complement, reference, city, state, zoneId: selectedZoneId }
        : undefined;
    writeCustomerProfile({
      phone: digits || undefined,
      name: name.trim() || undefined,
      email: email.trim() || undefined,
      cpf: doc.trim() || undefined,
      ...(entregaAddress
        ? {
            cep: cep.replace(/\D/g, "") || undefined,
            neighborhood: neighborhood || undefined,
            city: city || undefined,
            uf: state || undefined,
            address: entregaAddress,
          }
        : {}),
    });
    if (effectiveSlug && items.length > 0) {
      rememberRecentOrder({
        id: `wa-${Date.now()}`,
        number: Math.floor(Date.now() / 1000) % 10000,
        tenant_slug: effectiveSlug,
        status: "novo",
        mode: mode ?? "entrega",
        payment_label: "WhatsApp",
        pickup_location:
          (mode === "retirada" || mode === "consumo_local") && selectedPickupUnit
            ? { id: selectedPickupUnit.id, name: selectedPickupUnit.name, address: selectedPickupUnit.address, reference: selectedPickupUnit.reference ?? null }
            : null,
        total,
        created_at: new Date().toISOString(),
        items: items.map((i) => ({
          product_id: /^[0-9a-f-]{36}$/i.test(i.product.id) ? i.product.id : null,
          name_snapshot: i.product.name,
          qty: i.qty,
          unit_price: computeUnitPrice(i),
          addons: [
            ...(i.size ? [{ name: `Tamanho: ${i.size.name}`, price: 0 }] : []),
            ...(i.flavors ?? []).map((f) => ({ name: `Sabor: ${f.name}`, price: 0 })),
            ...(i.groupOptions ?? []).map((o) => ({ name: `${o.groupName}: ${o.name}`, price: Number(o.price) })),
            ...i.addons.map((a) => ({ name: a.name, price: Number(a.price) })),
          ],
          note: i.note ?? null,
        })),
      });
    }
    if (digits.length >= 10) {
      void (async () => {
        try {
          const { saveCustomerProfile } = await import("@/lib/customers.functions");
          const saved = await saveCustomerProfile({
            data: {
              phone: digits,
              name: name || null,
              email: email || null,
              cep: mode === "entrega" ? cep.replace(/\D/g, "") || null : null,
              city: mode === "entrega" ? city || null : null,
              uf: mode === "entrega" ? state || null : null,
              neighborhood: mode === "entrega" ? neighborhood || null : null,
              address:
                mode === "entrega"
                  ? { cep, street, number, neighborhood, complement, reference }
                  : null,
            },
          });
          if (saved.customer) {
            writeCustomerProfile({
              id: saved.customer.id,
              phone: saved.customer.phone,
              token: saved.customer.token,
              name: saved.customer.name,
              email: saved.customer.email,
              cep: saved.customer.cep,
              city: saved.customer.city,
              uf: saved.customer.uf,
              neighborhood: saved.customer.neighborhood,
              address: entregaAddress ?? saved.customer.address ?? undefined,
            });
          }
        } catch {
          /* never block the WhatsApp handoff */
        }
      })();
    }
    const url = buildWhatsAppLink(phone.startsWith("55") ? phone : "55" + phone, buildWhatsappOrderMessage());
    window.open(url, "_blank", "noopener");
    onOpenChange(false);
  };

  // Delivery zones (per-neighborhood). Only used to populate selector in neighborhood mode.
  const { data: zonesData } = useQuery({
    queryKey: ["public-delivery-zones", effectiveSlug],
    queryFn: () =>
      effectiveSlug
        ? listPublicDeliveryZones({ data: { tenant_slug: effectiveSlug } })
        : Promise.resolve({ zones: [] as PublicDeliveryZone[] }),
    enabled: !!effectiveSlug && deliveryMode === "neighborhood",
    staleTime: 60_000,
  });
  const zones = zonesData?.zones ?? [];

  // Resolve delivery fee from server (single source of truth).
  const cepDigitsOnly = cep.replace(/\D/g, "");
  const { data: feeResolution, isFetching: feeLoading } = useQuery<DeliveryFeeResolution>({
    queryKey: ["resolve-delivery-fee", effectiveSlug, cepDigitsOnly, neighborhood, selectedZoneId, street, number, city, state],
    queryFn: () =>
      resolveDeliveryFee({
        data: { tenant_slug: effectiveSlug, cep: cepDigitsOnly, neighborhood, zone_id: selectedZoneId, street, number, city, state },
      }),
    enabled: !!effectiveSlug && mode === "entrega" && (deliveryMode !== "km" || (!!street && !!number)),
    staleTime: 30_000,
  });

  const deliveryFee = isPresencaOnly ? 0 : (mode === "entrega" ? Number(feeResolution?.fee ?? 0) : 0);
  const deliveryAvailable = isPresencaOnly ? true : (mode !== "entrega" || (feeResolution?.available ?? false));
  const deliveryMinOrder = isPresencaOnly ? 0 : Number(feeResolution?.min_order_total ?? 0);
  // O desconto só vale com o pedido mínimo atingido para o subtotal atual dos itens.
  const usableCoupon = appliedCoupon && couponMissingAmount(appliedCoupon, subtotal) === 0 ? appliedCoupon : null;
  const discount = usableCoupon ? couponDiscount(usableCoupon, subtotal) : 0;

  // Cupons ativos da loja, exibidos no carrinho para o cliente ativar.
  const { data: publicCouponsData } = useQuery({
    queryKey: ["public-coupons", effectiveSlug],
    queryFn: () =>
      effectiveSlug
        ? listPublicCoupons({ data: { slug: effectiveSlug } })
        : Promise.resolve({ coupons: [] as PublicCoupon[], requestedCoupon: null }),
    enabled: !!effectiveSlug && open,
    staleTime: 60_000,
  });
  const storeCoupons = publicCouponsData?.coupons ?? [];
  const activeCouponListed = !!activeCouponCode && storeCoupons.some((c) => c.code.toUpperCase() === activeCouponCode);

  const activateCoupon = (code: string) => {
    setCouponHint(null);
    setCouponInput(code);
    setActiveCouponCode(code);
    const c = storeCoupons.find((x) => x.code.toUpperCase() === code);
    const missing = c ? couponMissingAmount(c, subtotal) : 0;
    if (missing > 0) toast.info(`Cupom ${code} ativado. Faltam ${brl(missing)} em itens para o desconto valer.`);
    else toast.success(`Cupom ${code} ativado!`);
  };
  const total = Math.max(0, subtotal - discount) + deliveryFee;

  // Auto-valida e sincroniza o cupom ativo (vindo do storefront, URL ou storage)
  useEffect(() => {
    if (!open || !effectiveSlug) return;
    const targetCode = (activeCouponCode || couponInput || "").trim().toUpperCase();
    if (!targetCode) {
      setAppliedCoupon(null);
      setCouponHint(null);
      return;
    }

    if (!couponInput && activeCouponCode) {
      setCouponInput(activeCouponCode);
    }

    if (subtotal <= 0) {
      setAppliedCoupon(null);
      setCouponHint(null);
      return;
    }

    let cancelled = false;
    setCouponLoading(true);
    validateCoupon({
      data: { tenant_slug: effectiveSlug, code: targetCode, subtotal },
    })
      .then((res) => {
        if (cancelled) return;
        setAppliedCoupon(res);
        setCouponHint(null);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setAppliedCoupon(null);
        if (err.message && err.message.toLowerCase().includes("pedido mínimo")) {
          setCouponHint(err.message);
        } else {
          setCouponHint(null);
          if (activeCouponCode && targetCode === activeCouponCode) {
            clearActiveCoupon();
            toast.error(`Cupom indisponível: ${err.message || "este cupom foi desativado ou expirou."}`);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setCouponLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, effectiveSlug, activeCouponCode, subtotal]);

  const applyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code || !effectiveSlug) return;
    setCouponLoading(true);
    setCouponHint(null);
    try {
      const res = await validateCoupon({
        data: { tenant_slug: effectiveSlug, code, subtotal },
      });
      setAppliedCoupon(res);
      setActiveCouponCode(res.code);
      toast.success(`Cupom ${res.code} aplicado!`);
    } catch (e) {
      setAppliedCoupon(null);
      const msg = (e as Error).message || "Cupom inválido";
      if (msg.toLowerCase().includes("pedido mínimo")) {
        setActiveCouponCode(code);
        setCouponHint(msg);
      } else {
        toast.error(msg);
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponHint(null);
    clearActiveCoupon();
  };

  // Dynamic CEP search (ViaCEP) with debounce + abort.
  useEffect(() => {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8) {
      setCepError(null);
      setCepLoading(false);
      return;
    }
    let cancelled = false;
    setCepError(null);
    setCepLoading(true);
    const t = setTimeout(async () => {
      const res = await lookupByCep(digits);
      if (cancelled) return;
      setCepLoading(false);
      if (res.status === "ok") {
        const r = res.results[0];
        setCepHasNeighborhood(!!r.bairro);
        setStreet((cur) => cur || r.logradouro);
        setNeighborhood((cur) => cur || r.bairro);
        setCity((cur) => cur || r.localidade);
        setState((cur) => cur || r.uf);
      } else if (res.status === "empty") {
        setCepHasNeighborhood(false);
        setCepError("CEP não encontrado");
      } else if (res.status === "error") {
        setCepHasNeighborhood(false);
        setCepError("Falha ao buscar CEP. Preencha manualmente.");
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cep]);

  const hasFormData = Boolean(
    cep ||
    street ||
    number ||
    neighborhood ||
    complement ||
    reference ||
    table ||
    name ||
    phone ||
    email ||
    doc ||
    generalNote ||
    couponInput ||
    appliedCoupon,
  );

  const clearForm = () => {
    setCep("");
    setStreet("");
    setNumber("");
    setNeighborhood("");
    setSelectedZoneId(null);
    setComplement("");
    setReference("");
    setTable("");
    setName("");
    setPhone("");
    setEmail("");
    setDoc("");
    setGeneralNote("");
    setCouponInput("");
    setAppliedCoupon(null);
    setCouponHint(null);
    clearActiveCoupon();
    setPaymentWhen(null);
    setPaymentMethod("PIX");
    setSelectedMethod(null);
    setDbOrderId(null);
    setDbOrderNumber(null);
    ensureOrderPromise.current = null;
    clearCheckoutKey();
    setPixData(null);
    setCardData(null);
    setCepError(null);
    setCepLoading(false);
    setReturnToReview(false);
    setHistory([]);
    setStep("mode");
    // toast.success("Campos limpos");
  };

  const requestClearForm = () => {
    if (hasFormData) setClearOpen(true);
    else clearForm();
  };

  const goTo = (next: Step) => {
    setHistory((h) => [...h, step]);
    setStep(next);
  };
  const goBack = () => {
    setHistory((h) => {
      const prev = h[h.length - 1];
      if (!prev) return h;
      setStep(prev);
      return h.slice(0, -1);
    });
  };
  const resetAll = () => {
    setStep("cart");
    setHistory([]);
    setReturnToReview(false);
    setDbOrderId(null);
    setDbOrderNumber(null);
    ensureOrderPromise.current = null;
    clearCheckoutKey();
    setPixData(null);
    setCardData(null);
    setSelectedMethod(null);
    setAppliedCoupon(null);
    setCouponHint(null);
    setCouponInput("");
  };

  const modeLabelMap: Record<Mode, string> = {
    entrega: "Entrega",
    retirada: "Retirada no local",
    consumo_local: "Consumo no local",
  };
  const paymentWhenLabel =
    paymentWhen === "agora"
      ? "Pagar agora"
      : paymentWhen === "na_retirada"
        ? mode === "entrega"
          ? "Pagar na entrega"
          : mode === "consumo_local"
            ? "Pagar no local"
            : "Pagar na retirada"
        : "";

  const schedulingEnabled = !isPresencaOnly && !!storefrontTenant?.schedulingEnabled && acceptsTakeout;

  const isAddressComplete =
    mode === "retirada"
      ? activePickupUnits.length < 2 || Boolean(selectedPickupUnit)
      : mode === "consumo_local"
        ? Boolean(table.trim()) && (activePickupUnits.length < 2 || Boolean(selectedPickupUnit))
        : mode === "entrega"
          ? Boolean(
              street.trim() &&
              number.trim() &&
              neighborhood.trim() &&
              !feeLoading &&
              deliveryAvailable &&
              (deliveryMinOrder <= 0 || subtotal >= deliveryMinOrder),
            )
          : false;

  const isCustomerComplete = Boolean(name.trim() && phoneRaw().length >= 10);

  const proceedToPayment = () => {
    if (isPresencaOnly) {
      setPaymentWhen(null);
      setSelectedMethod(null);
      setPaymentMethod("WhatsApp");
      goTo("review");
      return;
    }
    goTo("payment-method");
  };

  const handleContinueFromCart = () => {
    setReturnToReview(false);
    if (activeCouponCode && !usableCoupon && !couponLoading && subtotal > 0) {
      const c = storeCoupons.find((x) => x.code.toUpperCase() === activeCouponCode);
      const missing = c ? couponMissingAmount(c, subtotal) : 0;
      if (missing > 0) {
        toast.info(`Cupom ${activeCouponCode} ainda não vale: faltam ${brl(missing)} em itens. O pedido segue sem desconto.`);
      }
    }
    if (!storeOpen && !schedulingEnabled) {
      return toast.error("Esta loja está fechada no momento.");
    }
    if (!storeOpen && mode && mode !== "retirada") {
      setScheduledFor(null);
      goTo("mode");
      return;
    }
    if ((mode === "retirada" || mode === "consumo_local") && activePickupUnits.length >= 2 && !selectedPickupUnit) {
      goTo("mode-unit");
      return;
    }
    if (mode === "retirada" && schedulingEnabled && !scheduledFor) {
      goTo("when");
      return;
    }
    if (mode && isAddressComplete && isCustomerComplete) {
      if (isPresencaOnly || selectedMethod) {
        goTo("review");
        return;
      }
      proceedToPayment();
      return;
    }
    if (mode && isAddressComplete && !isCustomerComplete) {
      goTo("customer");
      return;
    }
    if (mode === "entrega") {
      goTo("mode-address");
      return;
    }
    if (mode === "consumo_local") {
      goTo("mode-table");
      return;
    }
    goTo("mode");
  };

  const selectMode = (m: Mode) => {
    if (!storeOpen && m !== "retirada") {
      toast.info("Com a loja fechada, apenas pedidos agendados para retirada estão disponíveis.");
      return;
    }
    setMode(m);
    if (m !== "retirada") {
      setScheduledFor(null);
    }
    if (m === "entrega") {
      goTo("mode-address");
      return;
    }
    if ((m === "retirada" || m === "consumo_local") && activePickupUnits.length >= 2) {
      goTo("mode-unit");
      return;
    }
    if (m === "consumo_local") {
      goTo("mode-table");
      return;
    }
    // retirada: exibe a opção de agendamento de forma clara assim que o cliente seleciona Retirada
    if (schedulingEnabled) {
      goTo("when");
      return;
    }
    if (returnToReview && isCustomerComplete && (isPresencaOnly || !!selectedMethod)) {
      setReturnToReview(false);
      goTo("review");
      return;
    }
    if (isCustomerComplete) {
      if (selectedMethod || isPresencaOnly) {
        goTo("review");
        return;
      }
      proceedToPayment();
      return;
    }
    goTo("customer");
  };

  const selectPickupUnit = (unit: PickupLocation) => {
    setPickupLocationId(unit.id);
    if (effectiveSlug && (mode === "retirada" || mode === "consumo_local")) {
      writeReceivePref(effectiveSlug, {
        mode,
        pickupLocationId: unit.id,
        pickupLocationName: unit.name,
        pickupLocationAddress: unit.address,
      });
    }
    if (mode === "consumo_local") {
      if (returnToReview && table.trim() && isCustomerComplete && (isPresencaOnly || !!selectedMethod)) {
        setReturnToReview(false);
        goTo("review");
        return;
      }
      goTo("mode-table");
      return;
    }
    // retirada
    if (schedulingEnabled) {
      goTo("when");
      return;
    }
    if (returnToReview && isCustomerComplete && (isPresencaOnly || !!selectedMethod)) {
      setReturnToReview(false);
      goTo("review");
      return;
    }
    if (isCustomerComplete) {
      if (selectedMethod || isPresencaOnly) {
        goTo("review");
        return;
      }
      proceedToPayment();
      return;
    }
    goTo("customer");
  };

  const confirmAddress = () => {
    if (!street.trim() || !number.trim() || !neighborhood.trim()) {
      return toast.error("Preencha rua, número e bairro");
    }
    if (feeLoading) {
      return toast.info("Calculando a taxa de entrega, aguarde um instante.");
    }
    if (!deliveryAvailable) {
      return toast.error(feeResolution?.message || "Endereço fora da área de entrega");
    }
    if (deliveryMinOrder > 0 && subtotal < deliveryMinOrder) {
      return toast.error(`Pedido mínimo para esta área: ${brl(deliveryMinOrder)}`);
    }
    // Persiste o endereço imediatamente para os próximos passos e próximos pedidos
    writeCustomerProfile({
      cep: cep.replace(/\D/g, "") || undefined,
      neighborhood: neighborhood.trim() || undefined,
      city: city.trim() || undefined,
      uf: state.trim() || undefined,
      address: {
        cep: cep.trim() || null,
        street: street.trim() || null,
        number: number.trim() || null,
        neighborhood: neighborhood.trim() || null,
        complement: complement.trim() || null,
        reference: reference.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        zoneId: selectedZoneId,
      },
    });
    if (effectiveSlug) {
      writeReceivePref(effectiveSlug, {
        mode: "entrega",
        fee: deliveryFee,
        label: `Entregar em ${[street.trim(), neighborhood.trim()].filter(Boolean).join(", ")}`,
        cep: cep.trim() || null,
        neighborhood: neighborhood.trim() || null,
        street: street.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        zoneId: selectedZoneId,
      });
    }
    if (returnToReview && isCustomerComplete && (isPresencaOnly || !!selectedMethod)) {
      setReturnToReview(false);
      goTo("review");
      return;
    }
    if (isCustomerComplete) {
      if (selectedMethod || isPresencaOnly) {
        goTo("review");
        return;
      }
      proceedToPayment();
      return;
    }
    goTo("customer");
  };

  const confirmTable = () => {
    if (!table.trim()) return toast.error("Informe a mesa/comanda");
    if (returnToReview && isCustomerComplete && (isPresencaOnly || !!selectedMethod)) {
      setReturnToReview(false);
      goTo("review");
      return;
    }
    if (isCustomerComplete) {
      if (selectedMethod || isPresencaOnly) {
        goTo("review");
        return;
      }
      proceedToPayment();
      return;
    }
    goTo("customer");
  };

  const confirmCustomer = () => {
    if (!name.trim()) return toast.error("Informe seu nome");
    if (phoneRaw().length < 10) return toast.error("Informe seu telefone/WhatsApp com DDD");
    // Salva progressivamente os dados do cliente no aparelho e sincroniza no servidor em segundo plano
    const digits = phoneRaw();
    const entregaAddress =
      mode === "entrega" && street.trim()
        ? { cep, street, number, neighborhood, complement, reference, city, state, zoneId: selectedZoneId }
        : undefined;
    writeCustomerProfile({
      name: name.trim(),
      phone: digits,
      email: email.trim() || undefined,
      cpf: doc.trim() || undefined,
      ...(entregaAddress
        ? {
            cep: cep.replace(/\D/g, "") || undefined,
            neighborhood: neighborhood.trim() || undefined,
            city: city.trim() || undefined,
            uf: state.trim() || undefined,
            address: entregaAddress,
          }
        : {}),
    });
    void (async () => {
      try {
        const { saveCustomerProfile } = await import("@/lib/customers.functions");
        const saved = await saveCustomerProfile({
          data: {
            phone: digits,
            name: name.trim(),
            email: email.trim() || null,
            cep: mode === "entrega" ? cep.replace(/\D/g, "") || null : null,
            city: mode === "entrega" ? city.trim() || null : null,
            uf: mode === "entrega" ? state.trim() || null : null,
            neighborhood: mode === "entrega" ? neighborhood.trim() || null : null,
            address:
              mode === "entrega" && street.trim()
                ? { cep, street, number, neighborhood, complement, reference }
                : null,
          },
        });
        if (saved.customer) {
          writeCustomerProfile({
            id: saved.customer.id,
            phone: saved.customer.phone,
            token: saved.customer.token,
          });
        }
      } catch {
        /* não bloqueia o checkout */
      }
    })();
    if (mode === "retirada" && !storeOpen && !scheduledFor) {
      goTo("when");
      return;
    }
    if (returnToReview && (isPresencaOnly || !!selectedMethod)) {
      setReturnToReview(false);
      goTo("review");
      return;
    }
    if (selectedMethod || isPresencaOnly) {
      goTo("review");
      return;
    }
    proceedToPayment();
  };

  const confirmWhen = () => {
    if (!storeOpen && !scheduledFor) return toast.error("Escolha um horário para agendar");
    if (!isCustomerComplete) {
      goTo("customer");
      return;
    }
    if (returnToReview && (isPresencaOnly || !!selectedMethod)) {
      setReturnToReview(false);
      goTo("review");
      return;
    }
    if (selectedMethod || isPresencaOnly) {
      goTo("review");
      return;
    }
    proceedToPayment();
  };

  // Persist a draft order if not already created (used before online MP call).
  // Returns the order id AND number to avoid React setState race conditions.
  const ensureOrder = async (methodLabel: string): Promise<{ id: string; number: number } | null> => {
    if (isPresencaOnly) {
      openWhatsappPresenca();
      return null;
    }
    if (dbOrderId && dbOrderNumber != null) return { id: dbOrderId, number: dbOrderNumber };

    if (ensureOrderPromise.current) {
      return ensureOrderPromise.current;
    }
    if (mode === "entrega" && !isPresencaOnly && (!number?.trim() || feeLoading || !deliveryAvailable)) {
      throw new Error(!number?.trim() ? "Informe o número do endereço." : feeLoading ? "Calculando a taxa de entrega, aguarde um instante." : (feeResolution?.message || "Não conseguimos calcular a taxa para este endereço."));
    }

    ensureOrderPromise.current = (async () => {
      try {
        // Só envia cupom já validado para o subtotal atual; abaixo do mínimo o pedido segue sem desconto.
        const targetCouponCode = usableCoupon?.code.trim().toUpperCase() || null;

        const { createOrder } = await import("@/lib/orders.functions");
        const res = await createOrder({
          data: {
            tenant_slug: effectiveSlug,
            customer_name: name,
            whatsapp: phone.replace(/\D/g, ""),
            mode: mode!,
            payment_label: `${paymentWhenLabel} · ${methodLabel}`,
            change_for: selectedMethod === "cash" && !cashChange.noChange ? cashChange.paid : null,
            no_change: selectedMethod === "cash" ? cashChange.noChange : false,
            delivery_fee: deliveryFee,
            delivery_fee_full: mode === "entrega" && !isPresencaOnly ? (feeResolution?.fee_full ?? deliveryFee) : null,
            delivery_fee_source: mode === "entrega" ? (feeResolution?.source ?? null) : null,
            delivery_neighborhood_snapshot:
              mode === "entrega" ? (feeResolution?.neighborhood ?? neighborhood ?? null) : null,
            address:
              mode === "entrega" ? { cep, street, number, neighborhood, complement, reference, city, state, ...(selectedZoneId ? { zone_id: selectedZoneId } : {}) } : null,
            table_label: mode === "consumo_local" ? table : null,
            pickup_location_id:
              (mode === "retirada" || mode === "consumo_local") && selectedPickupUnit ? selectedPickupUnit.id : null,
            pickup_location:
              (mode === "retirada" || mode === "consumo_local") && selectedPickupUnit
                ? {
                    id: selectedPickupUnit.id,
                    name: selectedPickupUnit.name,
                    address: selectedPickupUnit.address,
                    reference: selectedPickupUnit.reference ?? null,
                  }
                : null,
            customer_email: email.trim() || null,
            note: generalNote || null,
            coupon_code: targetCouponCode,
            scheduled_for: mode === "retirada" ? scheduledFor : null,
            idempotency_key: getCheckoutKey(),

            items: items.map((i) => {
              const sizeLabel = i.size ? [{ name: `Tamanho: ${i.size.name}`, price: 0 }] : [];
              const flavorLabels = (i.flavors ?? []).map((f) => ({
                name: `Sabor: ${f.name}`,
                price: 0,
              }));
              const groupLabels = (i.groupOptions ?? []).map((o) => ({
                name: `${o.groupName}: ${o.name}`,
                price: Number(o.price),
              }));
              const legacyAddons = i.addons.map((a) => ({ name: a.name, price: Number(a.price) }));
              return {
                product_id: /^[0-9a-f-]{36}$/i.test(i.product.id) ? i.product.id : null,
                name_snapshot: i.product.name,
                qty: i.qty,
                unit_price: computeUnitPrice(i),
                addons: [...sizeLabel, ...flavorLabels, ...groupLabels, ...legacyAddons],
                note: i.note ?? null,
              };
            }),
          },
        });
        const persistedItems = items.map((i) => ({
          product_id: /^[0-9a-f-]{36}$/i.test(i.product.id) ? i.product.id : null,
          name_snapshot: i.product.name,
          qty: i.qty,
          unit_price: computeUnitPrice(i),
          addons: [
            ...(i.size ? [{ name: `Tamanho: ${i.size.name}`, price: 0 }] : []),
            ...(i.flavors ?? []).map((f) => ({ name: `Sabor: ${f.name}`, price: 0 })),
            ...(i.groupOptions ?? []).map((o) => ({ name: `${o.groupName}: ${o.name}`, price: Number(o.price) })),
            ...i.addons.map((a) => ({ name: a.name, price: Number(a.price) })),
          ],
          note: i.note ?? null,
        }));
        if (res.customer) {
          writeCustomerProfile({
            id: res.customer.id,
            phone: res.customer.phone,
            token: res.customer.token,
            name: name.trim(),
            email: email.trim() || undefined,
            cpf: doc.trim() || undefined,
            ...(mode === "entrega" && street.trim()
              ? {
                  cep: cep.replace(/\D/g, "") || undefined,
                  neighborhood: neighborhood.trim() || undefined,
                  city: city.trim() || undefined,
                  uf: state.trim() || undefined,
                  address: { cep, street, number, neighborhood, complement, reference, city, state, zoneId: selectedZoneId },
                }
              : {}),
          });
        }
        if (res.order && effectiveSlug) {
          rememberRecentOrder({
            id: res.order.id,
            number: res.order.number,
            tenant_slug: effectiveSlug,
            status: res.order.status ?? "novo",
            mode: mode!,
            payment_label: `${paymentWhenLabel} · ${methodLabel}`,
            pickup_location:
              (mode === "retirada" || mode === "consumo_local") && selectedPickupUnit
                ? {
                    id: selectedPickupUnit.id,
                    name: selectedPickupUnit.name,
                    address: selectedPickupUnit.address,
                    reference: selectedPickupUnit.reference ?? null,
                  }
                : null,
            total: Number(res.order.total ?? total),
            created_at: res.order.created_at ?? new Date().toISOString(),
            items: persistedItems,
          });
        }
        if (!res.order) {
          openWhatsappPresenca();
          return null;
        }
        if (res.order.coupon_code && !appliedCoupon) {
          setAppliedCoupon({
            code: res.order.coupon_code,
            discount: Number(res.order.discount_amount ?? 0),
            discount_type: "fixed",
            discount_value: Number(res.order.discount_amount ?? 0),
            min_order_total: 0,
          });
        }
        setDbOrderId(res.order.id);
        setDbOrderNumber(res.order.number);
        return { id: res.order.id, number: res.order.number };
      } catch (err) {
        ensureOrderPromise.current = null;
        throw err;
      }
    })();

    return ensureOrderPromise.current;
  };

  const [pixRefused, setPixRefused] = useState<string | null>(null);
  useEffect(() => { if (open) loadMpSecurityScript(); }, [open]);

  const handleSelectMethod = (m: PaymentMethod) => {
    const isOnline = m === "pix_online" || m === "credit_card" || m === "debit_card";
    setPaymentWhen(isOnline ? "agora" : "na_retirada");
    setSelectedMethod(m);
    setPaymentMethod(getMethodLabel(m, mode));
    setPixRefused(null);
    setPixData(null);
    setCardData(null);

    if (m === "cash") {
      goTo("payment-cash");
    } else if (m === "pix_manual") {
      goTo("payment-pix");
    } else {
      setReturnToReview(false);
      goTo("review");
    }
  };

  const handleConfirmReview = async () => {
    if (submittingRef.current) return;
    if (isPresencaOnly) {
      openWhatsappPresenca();
      return;
    }
    if (!selectedMethod) {
      toast.error("Escolha uma forma de pagamento");
      goTo("payment-method");
      return;
    }
    const methodLabel = getMethodLabel(selectedMethod, mode);

    if (selectedMethod === "pix_online") {
      submittingRef.current = true;
      setSubmitting(true);
      setPixRefused(null);
      const toastId = toast.loading("Gerando transação Pix segura...");
      try {
        const persisted = await ensureOrder(methodLabel);
        if (!persisted) {
          toast.dismiss(toastId);
          return;
        }
        const { id: orderId } = persisted;
        const res = await createPixPayment({
          store_slug: effectiveSlug,
          order_id: orderId,
          payment_method: "pix_online",
          payer: {
            email: email || "",
            phone,
            first_name: name.split(" ")[0] || "Cliente",
            last_name: name.split(" ").slice(1).join(" ") || "Menuzin",
            ...(isValidCpf(doc) && {
              identification: { type: "CPF" as const, number: doc.replace(/\D/g, "") },
            }),
          },
          device_id: getMpDeviceId(),
        });
        toast.dismiss(toastId);
        if (!res.data?.qr_code) {
          setPixRefused("Não foi possível gerar o QR Code do Pix.");
          goTo("payment-method");
          return;
        }
        setPixData(res.data);
        goTo("payment-online-pix");
      } catch (err) {
        toast.dismiss(toastId);
        const raw = err instanceof Error ? err.message : "";
        const msg = !raw || raw.trim().startsWith("[") ? "Erro ao gerar pagamento Pix." : raw;
        setPixRefused(msg);
        toast.error(msg);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
      return;
    }

    if (selectedMethod === "credit_card" || selectedMethod === "debit_card") {
      submittingRef.current = true;
      setSubmitting(true);
      try {
        const persisted = await ensureOrder(methodLabel);
        if (!persisted) return;
        goTo("payment-online-card");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Falha ao iniciar pagamento.";
        toast.error(msg);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
      return;
    }

    await finalize();
  };

  const handleCardSubmit = async (cardInfo: {
    cardNumber: string;
    cardholderName: string;
    expirationMonth: string;
    expirationYear: string;
    securityCode: string;
    installments: number;
    cardToken: string;
  }) => {
    const persisted = await ensureOrder(selectedMethod ? getMethodLabel(selectedMethod, mode) : paymentMethod);
    if (!persisted) throw new Error("Pagamento online indisponível para este plano.");
    const { id: orderId } = persisted;
    const res = await createCardPayment({
      store_slug: effectiveSlug,
      order_id: orderId,
      payment_method: selectedMethod === "debit_card" ? "debit_card" : "credit_card",
      card_token: cardInfo.cardToken,
      installments: cardInfo.installments,
      payer: {
        email: email || "",
        phone,
        first_name: cardInfo.cardholderName.split(" ")[0] || "Titular",
        last_name: cardInfo.cardholderName.split(" ").slice(1).join(" ") || "Card",
        identification: { type: "CPF", number: (doc || "11111111111").replace(/\D/g, "") },
      },
    });
    setCardData(res.data);
    return res.data;
  };

  const finalize = async (approvedOverride?: boolean) => {
    if (submittingRef.current) return;
    if (isPresencaOnly) {
      openWhatsappPresenca();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);

    try {
      // Status mapping
      let finalPaymentStatus: "pending" | "approved" | "rejected" | "manual" = "pending";
      let mpPaymentId: string | undefined = undefined;

      if (selectedMethod === "pix_online") {
        finalPaymentStatus = (pixData?.payment_status as typeof finalPaymentStatus) || "pending";
        mpPaymentId = pixData?.payment_id;
      } else if (selectedMethod === "credit_card" || selectedMethod === "debit_card") {
        finalPaymentStatus = (cardData?.payment_status as typeof finalPaymentStatus) || "approved";
        mpPaymentId = cardData?.payment_id;
      } else if (
        selectedMethod === "cash" ||
        selectedMethod === "card_on_delivery" ||
        selectedMethod === "pix_manual"
      ) {
        finalPaymentStatus = "manual";
      }
      if (approvedOverride) finalPaymentStatus = "approved";

      const resolvedMethodLabel = selectedMethod ? getMethodLabel(selectedMethod, mode) : paymentMethod;

      // Ensure order persisted (for offline methods that skipped the online flow).
      // Use the returned values directly — dbOrderNumber state is not yet updated.
      let orderId: string;
      let orderNumber: number;
      try {
        const persisted = await ensureOrder(resolvedMethodLabel);
        if (!persisted) return;
        orderId = persisted.id;
        orderNumber = persisted.number;
      } catch (err) {
        console.error("Falha ao persistir pedido no banco:", err);
        toast.error("Não foi possível registrar o pedido. Tente novamente.");
        return;
      }

      const order = {
        number: orderNumber,
        id: orderId,
        customerName: name,
        whatsapp: phone.replace(/\D/g, ""),
        email,
        doc,
        mode: mode!,
        payment: `${paymentWhenLabel} · ${resolvedMethodLabel}`,
        paymentMethod: selectedMethod,
        paymentStatus: finalPaymentStatus,
        orderStatus: (finalPaymentStatus as string) === "approved" ? "new" : "pending_payment",
        mpPaymentId,
        items: items.map((i) => ({
          name: i.product.name,
          qty: i.qty,
          unitPrice: computeUnitPrice(i),
          addons: [
            ...(i.size ? [{ id: i.size.id, name: `Tamanho: ${i.size.name}`, price: 0 }] : []),
            ...(i.flavors ?? []).map((f) => ({ id: f.id, name: `Sabor: ${f.name}`, price: 0 })),
            ...(i.groupOptions ?? []).map((o) => ({
              id: o.id,
              name: `${o.groupName}: ${o.name}`,
              price: Number(o.price),
            })),
            ...i.addons,
          ],
          note: i.note,
        })),
        subtotal,
        deliveryFee,
        discountAmount: discount,
        couponCode: usableCoupon?.code ?? null,
        total,
        address:
          mode === "entrega"
            ? { cep, street, number, neighborhood, complement, reference }
            : undefined,
        table: mode === "consumo_local" ? table : undefined,
        note: generalNote,
      };
      try {
        sessionStorage.setItem(`order:${order.number}`, JSON.stringify(order));
      } catch {
        /* ignore */
      }
      try {
        const { saveLastOrderForSlug } = await import("@/components/storefront/MobileBottomNav");
        if (effectiveSlug)
          saveLastOrderForSlug(effectiveSlug, orderId, order.number);
      } catch {
        /* ignore */
      }
      // toast.success(`Pedido #${order.number} criado`);
      clear();
      clearActiveCoupon();
      onOpenChange(false);
      resetAll();
      navigate({
        to: "/$slug/acompanhar/$orderId",
        params: { slug: effectiveSlug, orderId },
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // ----- UI building blocks -----
  const Header = ({ title, right }: { title: string; right?: ReactNode }) => (
    <div className="flex items-center justify-between gap-3 border-b bg-card px-4 py-3.5 pr-12">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          size="icon"
          variant="ghost"
          className="h-9 w-9 shrink-0 text-foreground/80 hover:text-foreground"
          onClick={() => (history.length ? goBack() : onOpenChange(false))}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="truncate text-base sm:text-lg font-bold tracking-tight text-foreground">{title}</h2>
      </div>
      {right && <div className="flex shrink-0 items-center gap-1.5">{right}</div>}
    </div>
  );

  const StickySubtotal = ({
    cta,
    onCta,
    disabled,
    loading,
    compact,
  }: {
    cta?: string;
    onCta?: () => void;
    disabled?: boolean;
    loading?: boolean;
    compact?: boolean;
  }) => (
    <div className="border-t bg-card/95 backdrop-blur-md px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]">
      {compact ? (
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Total a pagar
            </p>
            <p className="text-2xl font-extrabold text-primary tabular-nums tracking-tight">
              {brl(total)}
            </p>
          </div>
          {cta && (
            <Button
              onClick={onCta}
              disabled={disabled || loading}
              className="h-12 flex-1 max-w-[210px] rounded-xl text-base font-bold shadow-md shadow-primary/25 transition-all hover:shadow-lg hover:shadow-primary/35 active:scale-[0.98]"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : cta}
            </Button>
          )}
        </div>
      ) : (
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-sm text-foreground/80">
              <span>Subtotal</span>
              <span className="font-medium tabular-nums">{brl(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex items-center justify-between gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                <span>Desconto</span>
                <span className="tabular-nums">− {brl(discount)}</span>
              </div>
            )}
            {deliveryFee > 0 && (
              <div className="flex items-center justify-between gap-2 text-sm text-foreground/80">
                <span>Taxa de entrega</span>
                <span className="font-medium tabular-nums">{brl(deliveryFee)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-2 border-t border-border/60 pt-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Total
              </p>
              <p className="text-2xl font-extrabold leading-none text-primary tabular-nums">
                {brl(total)}
              </p>
            </div>
          </div>
          {cta && (
            <Button
              onClick={onCta}
              disabled={disabled || loading}
              className="h-12 shrink-0 min-w-[120px] sm:min-w-[140px] rounded-xl text-sm sm:text-base font-semibold shadow-md shadow-primary/20"
            >
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : cta}
            </Button>
          )}
        </div>
      )}
    </div>
  );

  const OptionRow = ({
    icon,
    title,
    subtitle,
    badge,
    onClick,
    active,
    muted,
    disabled,
  }: {
    icon: ReactNode;
    title: string;
    subtitle?: string;
    badge?: string;
    onClick: () => void;
    active?: boolean;
    muted?: boolean;
    disabled?: boolean;
  }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left transition ${
        disabled ? "cursor-not-allowed opacity-55" : "hover:border-primary/40"
      } ${active ? "border-primary/60" : ""}`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${active
            ? "bg-primary/15 text-primary"
            : muted || disabled
              ? "bg-muted text-muted-foreground"
              : "bg-primary/10 text-primary"
          }`}
      >
        {icon}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <p className={`font-semibold ${muted || disabled ? "text-muted-foreground" : ""}`}>{title}</p>
          {badge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              <Clock className="h-3 w-3" />
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
    </button>
  );

  const ClearBtn = () => (
    <button
      onClick={requestClearForm}
      className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors"
      type="button"
    >
      <Eraser className="h-3.5 w-3.5" /> Limpar
    </button>
  );

  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) resetAll();
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-md">
        {/* CART */}
        {step === "cart" && (
          <>
            <Header
              title="Carrinho"
              right={
                items.length > 0 && (
                  <button
                    onClick={() => {
                      clear();
                      // toast.success("Carrinho esvaziado");
                    }}
                    className="text-sm font-semibold text-primary"
                  >
                    Limpar
                  </button>
                )
              }
            />
            <div className="flex-1 overflow-y-auto">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center text-muted-foreground">
                  <ShoppingBag className="h-12 w-12" />
                  <p className="mt-3">Seu carrinho está vazio</p>
                </div>
              ) : (
                <div className="bg-card">
                  <UpsellSuggestions onViewAll={() => onOpenChange(false)} />
                  <div className="divide-y">
                    {items.map((i) => {
                      const unit = computeUnitPrice(i);
                      const detailParts: string[] = [];
                      if (i.size) detailParts.push(i.size.name);
                      if (i.flavors && i.flavors.length)
                        detailParts.push(i.flavors.map((f) => f.name).join(" + "));
                      if (i.groupOptions && i.groupOptions.length)
                        detailParts.push(i.groupOptions.map((o) => o.name).join(", "));
                      if (i.addons.length) detailParts.push(i.addons.map((a) => a.name).join(", "));
                      const isFreeGift = i.note === "🎁 Brinde";
                      return (
                        <div key={i.uid} className="px-4 py-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold leading-tight">
                                {i.product.name}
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
                              <p className="mt-2 font-bold">
                                {isFreeGift ? "Grátis" : brl(unit * i.qty)}
                              </p>
                            </div>
                            {!isFreeGift && (
                              <button
                                className="text-sm font-semibold text-primary"
                                onClick={() => {
                                  if (onEditItem) {
                                    remove(i.uid);
                                    onEditItem(i);
                                  } else {
                                    onOpenChange(false);
                                  }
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
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-primary"
                                  onClick={() =>
                                    i.qty === 1 ? remove(i.uid) : update(i.uid, i.qty - 1)
                                  }
                                >
                                  {i.qty === 1 ? (
                                    <Trash2 className="h-4 w-4" />
                                  ) : (
                                    <Minus className="h-4 w-4" />
                                  )}
                                </Button>
                                <span className="w-6 text-center text-sm font-semibold">
                                  {i.qty}
                                </span>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-primary"
                                  onClick={() => update(i.uid, i.qty + 1)}
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    <div className="px-4 py-6 text-center">
                      <button
                        onClick={() => onOpenChange(false)}
                        className="text-sm font-bold text-primary"
                      >
                        Adicionar mais itens
                      </button>
                    </div>

                    {/* Cupom de desconto */}
                    <div className="mx-4 mb-4 rounded-2xl border bg-card p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <Ticket className="h-4 w-4 text-primary" /> Cupom de desconto
                        </div>
                        {usableCoupon && discount > 0 && (
                          <span className="text-xs font-bold text-success">- {brl(discount)}</span>
                        )}
                      </div>
                      <CartCouponList
                        coupons={storeCoupons}
                        subtotal={subtotal}
                        activeCode={activeCouponCode}
                        loading={couponLoading}
                        onActivate={activateCoupon}
                        onRemove={removeCoupon}
                      />
                      {activeCouponListed ? null : usableCoupon ? (
                        <div className="flex items-center justify-between rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5">
                          <div className="text-sm">
                            <div className="flex items-center gap-2">
                              <p className="font-mono font-bold text-success">{usableCoupon.code}</p>
                              <span className="rounded-md bg-success/20 px-1.5 py-0.5 text-[10px] font-bold text-success uppercase">
                                Aplicado
                              </span>
                            </div>
                            <p className="text-xs text-success font-medium mt-0.5">
                              Desconto de {brl(discount)} aplicado
                            </p>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-success hover:bg-success/20"
                            onClick={removeCoupon}
                            title="Remover cupom"
                          >
                            <XIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <Input
                              value={couponInput}
                              onChange={(e) => {
                                setCouponInput(e.target.value.toUpperCase());
                                setCouponHint(null);
                              }}
                              placeholder="Digite o código"
                              className="h-10 uppercase font-mono"
                              maxLength={40}
                            />
                            <Button
                              onClick={applyCoupon}
                              disabled={couponLoading || !couponInput}
                              className="h-10 px-4"
                            >
                              {couponLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                "Aplicar"
                              )}
                            </Button>
                          </div>
                          {couponHint && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2 leading-relaxed">
                              💡 {couponHint}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
            {items.length > 0 && (
              isPresencaOnly ? (
                <>
                  <div className="border-t bg-amber-50 px-4 py-2 text-xs text-amber-900">
                    Esta loja finaliza pedidos pelo WhatsApp. Continue para montar a mensagem completa.
                  </div>
                  <StickySubtotal cta="Continuar" onCta={handleContinueFromCart} />
                </>
              ) : (
                <StickySubtotal cta="Continuar" onCta={handleContinueFromCart} />
              )
            )}
          </>
        )}

        {/* MODE */}
        {step === "mode" && (
          <>
            <Header title="Opções de entrega" />
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {acceptsDelivery && (
                <OptionRow
                  icon={<Truck className="h-5 w-5" />}
                  title="Entrega"
                  subtitle={storeOpen ? "Receba em seu endereço" : "Indisponível com a loja fechada"}
                  onClick={() => selectMode("entrega")}
                  active={mode === "entrega"}
                  disabled={!storeOpen}
                />
              )}
              {acceptsTakeout && (
                <OptionRow
                  icon={<StoreIcon className="h-5 w-5" />}
                  title="Retirada"
                  subtitle={
                    activePickupUnits.length >= 2
                      ? `${activePickupUnits.length} unidades disponíveis (${activePickupUnits.map((u) => u.name).join(" · ")})`
                      : schedulingEnabled
                        ? storeOpen
                          ? "Retire agora ou agende o horário"
                          : "Agende o horário da sua retirada"
                        : "Retire no estabelecimento"
                  }
                  badge={schedulingEnabled ? "Agendamento disponível" : undefined}
                  onClick={() => selectMode("retirada")}
                  active={mode === "retirada"}
                />
              )}
              {acceptsDinein && (
                <OptionRow
                  icon={<Utensils className="h-5 w-5" />}
                  title="Consumo no local"
                  subtitle={
                    !storeOpen
                      ? "Indisponível com a loja fechada"
                      : activePickupUnits.length >= 2
                        ? `${activePickupUnits.length} unidades disponíveis (${activePickupUnits.map((u) => u.name).join(" · ")})`
                        : "Consuma no estabelecimento"
                  }
                  onClick={() => selectMode("consumo_local")}
                  active={mode === "consumo_local"}
                  disabled={!storeOpen}
                />
              )}
            </div>
            <StickySubtotal />
          </>
        )}

        {/* MODE - UNIT (Matriz / Filial para Retirada ou Consumo no Local) */}
        {step === "mode-unit" && (
          <>
            <Header
              title={mode === "consumo_local" ? "Escolha a unidade" : "Onde você vai retirar?"}
            />
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <p className="text-xs text-muted-foreground">
                {mode === "consumo_local"
                  ? "Selecione em qual unidade você está consumindo:"
                  : "Selecione em qual unidade você vai retirar seu pedido:"}
              </p>
              {activePickupUnits.map((unit) => (
                <OptionRow
                  key={unit.id}
                  icon={<MapPin className="h-5 w-5" />}
                  title={unit.name}
                  subtitle={[unit.address, unit.reference ? `Ref.: ${unit.reference}` : ""].filter(Boolean).join(" · ")}
                  active={selectedPickupUnit?.id === unit.id}
                  onClick={() => selectPickupUnit(unit)}
                />
              ))}
            </div>
            <StickySubtotal />
          </>
        )}

        {/* MODE - ADDRESS */}
        {step === "mode-address" && (
          <>
            <Header title="Endereço de entrega" right={<ClearBtn />} />
            <div className="flex-1 overflow-y-auto p-4">
              {(acceptsTakeout || acceptsDinein) && (
                <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">Modalidade: <strong className="text-foreground">Entrega</strong></span>
                  <button
                    type="button"
                    onClick={() => goTo("mode")}
                    className="font-semibold text-primary hover:underline"
                  >
                    Trocar para Retirada / Local
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Label>CEP</Label>
                  <Input
                    value={cep}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 8);
                      const masked = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
                      setCep(masked);
                    }}
                    placeholder="00000-000"
                    inputMode="numeric"
                    className="mt-1.5 h-11"
                  />
                  {cepLoading && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin" /> Buscando endereço…
                    </p>
                  )}
                  {cepError && !cepLoading && (
                    <p className="mt-1 text-xs text-destructive">{cepError}</p>
                  )}
                </div>
                <div className="col-span-2">
                  <Label>Rua *</Label>
                  <Input
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="mt-1.5 h-11"
                  />
                </div>
                <div>
                  <Label>Número *</Label>
                  <Input
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    className="mt-1.5 h-11"
                  />
                </div>
                <div>
                  <Label>Bairro *</Label>
                  {deliveryMode === "neighborhood" && zones.length > 0 ? (
                    <Select
                      value={selectedZoneId ?? zones.find((x) => x.neighborhood === neighborhood)?.id ?? ""}
                      onValueChange={(val) => {
                        const matched = zones.find((x) => x.id === val);
                        if (matched) {
                          setSelectedZoneId(matched.id);
                          setNeighborhood(matched.neighborhood);
                          if (matched.cep_start && !cep) {
                            const d = matched.cep_start.replace(/\D/g, "");
                            const masked = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
                            setCep(masked);
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="mt-1.5 h-11">
                        <SelectValue placeholder="Selecione o bairro" />
                      </SelectTrigger>
                      <SelectContent>
                        {(() => {
                          const nameCounts: Record<string, number> = {};
                          for (const z of zones) {
                            nameCounts[z.neighborhood] = (nameCounts[z.neighborhood] || 0) + 1;
                          }
                          const formatCep = (s?: string | null) => (s && s.length > 5 ? `${s.slice(0, 5)}-${s.slice(5)}` : s || "");
                          return zones.map((z) => {
                            const isDuplicate = (nameCounts[z.neighborhood] ?? 0) > 1;
                            const rangeLabel = isDuplicate || z.cep_start
                              ? z.cep_start && z.cep_end
                                ? z.cep_start === z.cep_end
                                  ? ` (CEP ${formatCep(z.cep_start)})`
                                  : ` (CEP ${formatCep(z.cep_start)} a ${formatCep(z.cep_end)})`
                                : ""
                              : "";
                            return (
                              <SelectItem key={z.id} value={z.id}>
                                {z.neighborhood}{rangeLabel} — {brl(z.fee)}
                              </SelectItem>
                            );
                          });
                        })()}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      readOnly={cepHasNeighborhood}
                      className={`mt-1.5 h-11 ${cepHasNeighborhood ? "cursor-not-allowed bg-muted/40" : ""}`}
                    />
                  )}
                </div>
                <p className="col-span-2 -mt-1 text-[11px] text-muted-foreground">
                  Preenchemos rua e bairro pelo CEP. Se o nome da rua vier incompleto, você pode corrigir.
                </p>
                <div className="col-span-2">
                  <Label>Complemento</Label>
                  <Input
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                    className="mt-1.5 h-11"
                  />
                </div>
                <div className="col-span-2">
                  <Label>Ponto de referência</Label>
                  <Input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="mt-1.5 h-11"
                  />
                </div>
              </div>

              {/* Delivery fee feedback */}
              <div className="mt-4 rounded-lg border bg-card p-3 text-sm">
                {feeLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Calculando taxa de entrega…
                  </div>
                ) : feeResolution?.mode === "none" ? (
                  <div className="flex items-center justify-between">
                    <span>Taxa de entrega</span>
                    <span className="font-semibold text-success">Grátis</span>
                  </div>
                ) : feeResolution?.available ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span>
                        Taxa de entrega
                        {feeResolution.neighborhood ? ` (${feeResolution.neighborhood})` : ""}
                      </span>
                      <span className="font-semibold">{brl(feeResolution.fee)}</span>
                    </div>
                    {(feeResolution.store_share ?? 0) > 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        Taxa de {brl(feeResolution.fee_full ?? 0)} — a loja paga {brl(feeResolution.store_share ?? 0)}, você paga {brl(feeResolution.fee)}
                      </p>
                    )}
                    {deliveryMinOrder > 0 && (
                      <p className="text-[11px] text-muted-foreground">
                        Pedido mínimo: {brl(deliveryMinOrder)}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-destructive text-xs">
                    {feeResolution?.message ||
                      "Informe o CEP ou bairro para calcular a taxa de entrega."}
                  </p>
                )}
              </div>
            </div>
            <StickySubtotal
              cta="Confirmar endereço"
              onCta={confirmAddress}
              disabled={!deliveryAvailable || feeLoading}
            />
          </>
        )}

        {/* MODE - TABLE */}
        {step === "mode-table" && (
          <>
            <Header title="Mesa / Comanda" right={<ClearBtn />} />
            <div className="flex-1 overflow-y-auto p-4">
              <Label>Mesa ou número da comanda *</Label>
              <Input
                value={table}
                onChange={(e) => setTable(e.target.value)}
                placeholder="Ex: Mesa 7"
                className="mt-1.5 h-11"
              />
            </div>
            <StickySubtotal cta="Confirmar" onCta={confirmTable} />
          </>
        )}

        {/* PAYMENT - METHOD (UNIFICADO) */}
        {step === "payment-method" && (
          <>
            <Header title="Forma de pagamento" />
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {pixRefused && (
                <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3">
                  <p className="text-sm font-semibold text-destructive">Pix recusado pelo Mercado Pago</p>
                  <p className="text-xs text-muted-foreground">{pixRefused}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { setPixRefused(null); handleSelectMethod("pix_online"); }}>
                      Tentar novamente
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { setPixRefused(null); setSelectedMethod(null); }}>
                      Escolher outra forma de pagamento
                    </Button>
                  </div>
                </div>
              )}
              <PaymentMethodSelector
                settings={settings}
                paymentWhen="all"
                mode={mode ?? "entrega"}
                selectedMethod={selectedMethod}
                onSelectMethod={handleSelectMethod}
              />
            </div>
            <StickySubtotal />
          </>
        )}

        {/* PAYMENT - ONLINE - PIX */}
        {step === "payment-online-pix" && pixData && (
          <>
            <Header title="Pagamento Pix" />
            <div className="flex-1 overflow-y-auto bg-card">
              <PixCheckout
                pixData={pixData}
                amount={total}
                storeSlug={effectiveSlug}
                onSuccess={() => void finalize(true)}
                onCancel={() => {
                  setPixData(null);
                  setSelectedMethod(null);
                  setStep("payment-method");
                }}
              />
            </div>
            <StickySubtotal />
          </>
        )}

        {/* PAYMENT - ONLINE - CARD */}
        {step === "payment-online-card" && (
          <>
            <Header title="Pagamento com Cartão" />
            <div className="flex-1 overflow-y-auto bg-card">
              <CardCheckout
                amount={total}
                publicKey={settings?.mp_public_key || ""}
                onSubmit={handleCardSubmit}
                onSuccess={() => void finalize(true)}
                onCancel={() => {
                  setCardData(null);
                  setSelectedMethod(null);
                  setStep("payment-method");
                }}
              />
            </div>
            <StickySubtotal />
          </>
        )}

        {/* PAYMENT - PIX */}
        {step === "payment-pix" && (
          <>
            <Header title="Pagamento com PIX" />
            <div className="flex-1 overflow-y-auto p-4">
              {(() => {
                const keyTypeLabel: Record<string, string> = {
                  cpf: "CPF",
                  cnpj: "CNPJ",
                  email: "E-mail",
                  phone: "Telefone",
                  random: "Aleatória",
                };
                const pixKey = settings?.pix_manual_key?.trim();
                const receiver = settings?.pix_manual_receiver?.trim();
                const kt = settings?.pix_manual_key_type;
                const ktLabel = kt ? keyTypeLabel[kt] ?? kt : null;
                if (!pixKey) {
                  return (
                    <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
                      Esta loja ainda não configurou a chave PIX. Escolha outra forma de pagamento.
                    </div>
                  );
                }
                return (
                  <div className="rounded-2xl border bg-card p-5">
                    <p className="text-sm text-muted-foreground">
                      Chave PIX{ktLabel ? ` (${ktLabel})` : ""}
                    </p>
                    <p className="mt-1 break-all font-mono text-primary">{pixKey}</p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3 h-9"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(pixKey);
                          toast.success("Chave PIX copiada!");
                        } catch {
                          toast.error("Não foi possível copiar");
                        }
                      }}
                    >
                      Copiar chave
                    </Button>
                    {receiver && (
                      <p className="mt-3 text-xs text-muted-foreground">Recebedor: {receiver}</p>
                    )}
                    <p className="mt-3 text-xs">
                      Envie o comprovante pelo WhatsApp após finalizar o pedido.
                    </p>
                  </div>
                );
              })()}
            </div>
            <StickySubtotal
              cta="Continuar"
              onCta={() => {
                setReturnToReview(false);
                goTo("review");
              }}
            />
          </>
        )}


        {/* PAYMENT - CASH */}
        {step === "payment-cash" && (
          <>
            <Header title="Pagamento em dinheiro" />
            <div className="flex-1 overflow-y-auto p-4">
              <CashChangePicker
                total={total}
                value={cashChange}
                onChange={setCashChange}
                rules={{ accepts100: settings?.cash_accepts_100 ?? true, accepts200: settings?.cash_accepts_200 ?? true }}
              />
            </div>
            <StickySubtotal
              cta="Continuar"
              disabled={!!cashChangeError(total, cashChange, { accepts100: settings?.cash_accepts_100 ?? true, accepts200: settings?.cash_accepts_200 ?? true })}
              onCta={() => {
                setReturnToReview(false);
                goTo("review");
              }}
            />
          </>
        )}

        {/* CUSTOMER */}
        {step === "customer" && (
          <>
            <Header title="Insira seus dados" right={<ClearBtn />} />
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {usingSavedProfile && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">
                    Usando seus dados salvos neste dispositivo.
                  </span>
                  <button
                    type="button"
                    onClick={forgetSavedProfile}
                    className="shrink-0 font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    Não sou eu
                  </button>
                </div>
              )}
              <div>
                <Label>
                  Nome <span className="text-primary">*</span>
                </Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Insira seu nome"
                  className="mt-1.5 h-11"
                />
              </div>
              <div>
                <Label>
                  Telefone <span className="text-primary">*</span>
                </Label>
                <div className="mt-1.5 flex gap-2">
                  <div className="flex h-11 items-center gap-1 rounded-md border bg-card px-3 text-sm">
                    🇧🇷 +55
                  </div>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(maskPhone(e.target.value))}
                    placeholder="(00) 00000-0000"
                    inputMode="tel"
                    maxLength={15}
                    className="h-11 flex-1"
                  />
                </div>
              </div>
              <div>
                <Label>Observação geral</Label>
                <Textarea
                  value={generalNote}
                  onChange={(e) => setGeneralNote(e.target.value)}
                  placeholder="Alguma observação para o pedido?"
                  className="mt-1.5"
                />
              </div>
            </div>
            <StickySubtotal cta="Confirmar" onCta={confirmCustomer} />
          </>
        )}

        {/* WHEN (agora / agendar) */}
        {step === "when" && mode && (
          <>
            <Header title={mode === "entrega" ? "Entregar meu pedido" : mode === "retirada" ? "Retirar meu pedido" : "Consumir no local"} />
            <ScheduleStep
              mode={mode}
              storeName={selectedPickupUnit ? `${tenant?.name ?? ""} · ${selectedPickupUnit.name}` : (tenant?.name ?? "")}
              addressLines={
                mode === "entrega"
                  ? [`${street}${number ? ", " + number : ""}`, neighborhood, [city, state].filter(Boolean).join(", ") + (cep ? ` - ${cep}` : "")]
                  : selectedPickupUnit
                    ? [selectedPickupUnit.address, selectedPickupUnit.reference ? `Ref.: ${selectedPickupUnit.reference}` : ""].filter(Boolean)
                    : [
                      `${tenantAddress}${storefrontTenant?.addressNumber ? ", " + storefrontTenant.addressNumber : ""}`,
                      storefrontTenant?.neighborhood ?? "",
                      [storefrontTenant?.city, storefrontTenant?.state].filter(Boolean).join(", ") + (storefrontTenant?.cep ? ` - ${storefrontTenant.cep}` : ""),
                    ]
              }
              storeOpen={storeOpen}
              nowLabel={(mode === "entrega" ? storefrontTenant?.deliveryTime : storefrontTenant?.takeoutTime) ?? storefrontTenant?.prepTime ?? null}
              hoursSchedule={storefrontTenant?.hoursSchedule ?? []}
              slotMinutes={storefrontTenant?.schedulingSlotMinutes ?? 10}
              daysAhead={storefrontTenant?.schedulingDaysAhead ?? 7}
              leadMinutes={(mode === "entrega" ? storefrontTenant?.deliveryTimeMin : storefrontTenant?.takeoutTimeMin) ?? 30}
              value={scheduledFor}
              onChange={setScheduledFor}
              onChangeMode={() => goTo("mode")}
              onContinue={confirmWhen}
            />
          </>
        )}

        {/* REVIEW */}
        {step === "review" && (
          <>
            <Header
              title="Revisar pedido"
              right={
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 px-2 text-xs font-medium text-muted-foreground hover:text-destructive gap-1"
                    onClick={requestClearForm}
                    title="Limpar formulário"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    <span>Limpar</span>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    title="Voltar ao início"
                    onClick={() => {
                      onOpenChange(false);
                      resetAll();
                    }}
                  >
                    <Home className="h-4 w-4" />
                  </Button>
                </div>
              }
            />
            <div className="flex-1 space-y-3.5 overflow-y-auto bg-muted/20 dark:bg-zinc-950/40 p-4 pb-8">
              <UpsellSuggestions onViewAll={() => onOpenChange(false)} />

              {/* Items */}
              <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary">
                      <ShoppingBag className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">Itens do pedido</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                        {items.reduce((s, i) => s + i.qty, 0)} {items.reduce((s, i) => s + i.qty, 0) === 1 ? "item" : "itens"}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setReturnToReview(false);
                      setStep("cart");
                    }}
                    className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors py-1 px-2.5 rounded-lg hover:bg-primary/5 active:scale-95"
                  >
                    Alterar itens
                  </button>
                </div>

                <div className="mt-3 divide-y divide-border/40">
                  {items.map((i) => {
                    const unit = computeUnitPrice(i);
                    const detailParts: string[] = [];
                    if (i.size) detailParts.push(i.size.name);
                    if (i.flavors && i.flavors.length)
                      detailParts.push(i.flavors.map((f) => f.name).join(" + "));
                    if (i.groupOptions && i.groupOptions.length)
                      detailParts.push(i.groupOptions.map((o) => o.name).join(", "));
                    if (i.addons.length) detailParts.push(i.addons.map((a) => a.name).join(", "));
                    const isFreeGift = i.note === "🎁 Brinde";

                    return (
                      <div key={i.uid} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-primary/10 px-1 text-xs font-bold text-primary">
                              {i.qty}x
                            </span>
                            <span className="font-semibold text-foreground leading-tight">
                              {i.product.name}
                            </span>
                            {isFreeGift && (
                              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.2 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                                Brinde
                              </span>
                            )}
                          </div>
                          {detailParts.length > 0 && (
                            <p className="mt-0.5 text-xs text-muted-foreground pl-6">
                              {detailParts.join(" · ")}
                            </p>
                          )}
                          {i.note && !isFreeGift && (
                            <p className="mt-0.5 text-xs text-amber-600 dark:text-amber-400 pl-6 italic">
                              Obs: {i.note}
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-foreground tabular-nums whitespace-nowrap">
                          {isFreeGift ? "Grátis" : brl(unit * i.qty)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mode & Address */}
              <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary">
                      {mode === "entrega" ? (
                        <Truck className="h-4 w-4" />
                      ) : mode === "retirada" ? (
                        <StoreIcon className="h-4 w-4" />
                      ) : (
                        <Utensils className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <span className="text-sm font-bold text-foreground">
                        {mode === "entrega" ? "Entrega" : mode === "retirada" ? "Retirada" : "Consumo no local"}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setReturnToReview(true);
                      goTo("mode");
                    }}
                    className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors py-1 px-2.5 rounded-lg hover:bg-primary/5 active:scale-95"
                  >
                    Alterar
                  </button>
                </div>

                {mode === "retirada" && (schedulingEnabled || scheduledFor) && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-xs font-semibold text-primary">
                    <div className="flex min-w-0 items-center gap-2">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {scheduledFor
                          ? `Retirada agendada: ${formatScheduledLong(scheduledFor, storefrontTenant?.schedulingSlotMinutes ?? 10)}`
                          : `Retirar agora${
                              storefrontTenant?.takeoutTime || storefrontTenant?.prepTime
                                ? ` (${storefrontTenant?.takeoutTime ?? storefrontTenant?.prepTime})`
                                : ""
                            }`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReturnToReview(true);
                        goTo("when");
                      }}
                      className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground hover:opacity-90 transition"
                    >
                      {scheduledFor ? "Alterar horário" : "Agendar retirada"}
                    </button>
                  </div>
                )}

                {mode === "entrega" && (
                  <div className="mt-3 text-sm space-y-1.5">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground leading-snug">
                          {street}, {number}
                          {complement ? ` · ${complement}` : ""}
                        </p>
                        {neighborhood && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Bairro: <span className="font-medium text-foreground">{neighborhood}</span>
                            {cep ? ` · CEP ${cep}` : ""}
                          </p>
                        )}
                        {reference && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Ponto de ref.: <span className="italic text-foreground/80">{reference}</span>
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          {deliveryFee > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                              Taxa de entrega: <strong className="text-primary">{brl(deliveryFee)}</strong>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              Taxa de entrega: Grátis
                            </span>
                          )}
                          {deliveryMinOrder > 0 && (
                            <span className="text-[11px] text-muted-foreground">
                              (Mínimo: {brl(deliveryMinOrder)})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {mode === "retirada" && (
                  <div className="mt-3 text-sm space-y-2">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                      <div className="min-w-0 flex-1">
                        {selectedPickupUnit && (
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                              Unidade: {selectedPickupUnit.name}
                            </span>
                            {activePickupUnits.length >= 2 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReturnToReview(true);
                                  goTo("mode-unit");
                                }}
                                className="text-[11px] font-semibold text-primary underline underline-offset-2"
                              >
                                Trocar unidade
                              </button>
                            )}
                          </div>
                        )}
                        <p className="font-semibold text-foreground">{effectivePickupAddress || "Endereço do estabelecimento"}</p>
                        {selectedPickupUnit?.reference && (
                          <p className="text-xs text-muted-foreground mt-0.5">Ref.: {selectedPickupUnit.reference}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-0.5">Retirada direta no balcão</p>
                      </div>
                    </div>
                    {effectivePickupAddress && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(effectivePickupAddress)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1"
                      >
                        <Map className="h-3.5 w-3.5" /> Ver rota no Google Maps
                      </a>
                    )}
                  </div>
                )}

                {mode === "consumo_local" && (
                  <div className="mt-3 space-y-2 text-sm">
                    {selectedPickupUnit && (
                      <div className="flex items-start justify-between gap-2 rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-primary">Unidade: {selectedPickupUnit.name}</p>
                          <p className="text-xs text-muted-foreground">{selectedPickupUnit.address}</p>
                        </div>
                        {activePickupUnits.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setReturnToReview(true);
                              goTo("mode-unit");
                            }}
                            className="shrink-0 text-[11px] font-semibold text-primary underline underline-offset-2"
                          >
                            Trocar
                          </button>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Mesa ou Comanda:</span>
                      <span className="font-bold text-foreground text-base bg-muted px-2.5 py-0.5 rounded-lg">{table}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Customer + Observação inline */}
              <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary">
                      <User className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-bold text-foreground">Identificação do cliente</span>
                  </div>
                  <button
                    onClick={() => {
                      setReturnToReview(true);
                      goTo("customer");
                    }}
                    className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors py-1 px-2.5 rounded-lg hover:bg-primary/5 active:scale-95"
                  >
                    Alterar
                  </button>
                </div>

                <div className="mt-3 text-sm space-y-1.5">
                  <p className="font-semibold text-foreground">{name}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Phone className="h-3.5 w-3.5 text-primary" /> +55 {phone}
                    </span>
                    {email && (
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        · <Mail className="h-3.5 w-3.5" /> {email}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 border-t border-border/40 pt-2.5">
                    <Label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <FileText className="h-3.5 w-3.5 text-primary" /> Observação geral (opcional)
                    </Label>
                    <Textarea
                      value={generalNote}
                      onChange={(e) => setGeneralNote(e.target.value)}
                      placeholder="Ex.: sem campainha, retirar cebola, ponto de atenção..."
                      rows={2}
                      className="mt-1.5 min-h-[58px] resize-none text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Payment */}
              <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border/40">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary">
                      {selectedMethod === "cash" ? (
                        <DollarSign className="h-4 w-4" />
                      ) : selectedMethod === "pix_online" || selectedMethod === "pix_manual" ? (
                        <Smartphone className="h-4 w-4" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <span className="text-sm font-bold text-foreground">
                        {isPresencaOnly ? "Pagamento" : (paymentWhenLabel || "Pagamento")}
                      </span>
                    </div>
                  </div>
                  {!isPresencaOnly && (
                    <button
                      onClick={() => {
                        setReturnToReview(true);
                        goTo("payment-method");
                      }}
                      className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors py-1 px-2.5 rounded-lg hover:bg-primary/5 active:scale-95"
                    >
                      Alterar
                    </button>
                  )}
                </div>

                {pixRefused && (
                  <div className="mt-3 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
                    {pixRefused}
                  </div>
                )}

                {isPresencaOnly ? (
                  <div className="mt-3 text-sm space-y-1">
                    <p className="font-semibold text-foreground">Finalização pelo WhatsApp</p>
                    <p className="text-xs text-muted-foreground">
                      Ao enviar, abriremos o WhatsApp da loja com todos os dados do pedido preenchidos.
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 text-sm space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-foreground">
                        {selectedMethod ? getMethodLabel(selectedMethod, mode) : paymentMethod}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {paymentWhen === "agora"
                        ? "Pagamento online aprovado no aplicativo"
                        : mode === "entrega"
                          ? "Pagamento presencial no ato da entrega"
                          : mode === "consumo_local"
                            ? "Pagamento presencial na finalização da comanda"
                            : "Pagamento presencial no ato da retirada"}
                    </p>
                    {selectedMethod === "cash" && (
                      <div className="mt-2 rounded-xl bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-amber-900 dark:text-amber-300">
                        {cashChange.noChange ? (
                          <span className="font-medium">💵 Sem troco (valor exato)</span>
                        ) : cashChange.paid ? (
                          <div className="space-y-0.5">
                            <p>💵 Pagamento com: <strong>{brl(cashChange.paid)}</strong></p>
                            <p>Troco a devolver: <strong className="text-primary">{brl(changeDue(total, cashChange.paid))}</strong></p>
                          </div>
                        ) : (
                          <span className="font-medium">💵 Pagamento em dinheiro</span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <StickySubtotal
              cta={
                selectedMethod === "pix_online"
                  ? "Gerar Pix"
                  : selectedMethod === "credit_card" || selectedMethod === "debit_card"
                    ? "Pagar com Cartão"
                    : isPresencaOnly
                      ? "Enviar pelo WhatsApp"
                      : "Fazer pedido"
              }
              onCta={() => void handleConfirmReview()}
              loading={submitting}
              disabled={submitting}
            />
          </>
        )}
      </SheetContent>
      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar formulário?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso vai apagar endereço, dados do cliente, cupom e observações. Os itens do carrinho
              serão mantidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={clearForm}>Limpar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
