import { isHidden } from "@/lib/feature-flags";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { lookupByCep } from "@/lib/viacep";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Loader2, PartyPopper, ArrowRight, Rocket, Download, Share2, AlertTriangle, LocateFixed, Search, MapPin, CalendarClock, Plus, Trash2, Store as StoreIcon } from "lucide-react";
import { toast } from "sonner";
import { formatCep, formatCnpjCpf } from "@/lib/format";
import { maskPhone, stripBrazilDdi } from "@/lib/masks";
import { getMyTenant, updateMyTenant } from "@/lib/tenants.functions";
import { setStoreDeparturePoint } from "@/lib/delivery-zones.functions";
import { getMyAdminAccount, updateMyAdminAccount } from "@/lib/account.functions";
import { listMyCategories, listMyProducts } from "@/lib/catalog-admin.functions";
import {
  defaultSchedule,
  normalizeSchedule,
  WEEKDAY_LABELS,
  WEEKDAY_ORDER,
  type HoursSchedule,
  type WeekdayCode,
} from "@/lib/store-hours";
import { BusinessTypesField } from "@/components/admin/BusinessTypesField";
import { PrinterConfigModal } from "@/components/printer/PrinterConfigModal";
import { QzInstallGuide } from "@/components/printer/QzInstallGuide";
import { listQzPrintersWithDefault, QzNotRunningError, checkQzStatusAndTrust } from "@/lib/qz-tray";
import { type BusinessType } from "@/lib/business-types";
import type { PickupLocation } from "@/lib/domain-types";
import { normalizePickupLocations } from "@/lib/pickup-locations";

export const Route = createFileRoute("/admin/configuracoes/")({ component: SettingsPage });


type FormState = {
  name: string;
  whatsapp: string;
  description: string;
  address: string;
  address_number: string;
  address_reference: string;
  neighborhood: string;
  cep: string;
  document: string;
  city: string;
  state: string;
  delivery_fee: number;
  min_order: number;
  prep_time: string;
  delivery_time_min: string;
  delivery_time_max: string;
  takeout_time_min: string;
  takeout_time_max: string;
  pos_paper_width: "55mm" | "80mm";
  hours_schedule: HoursSchedule;
  accepts_delivery: boolean;
  accepts_takeout: boolean;
  accepts_dinein: boolean;
  pickup_locations: PickupLocation[];
  scheduling_enabled: boolean;
  scheduling_slot_minutes: number;
  scheduling_days_ahead: number;
  business_types: BusinessType[];
};

type DepartureTenant = {
  delivery_mode?: string | null;
  geo_manual?: boolean | null;
  geo_lat?: number | null;
  geo_lng?: number | null;
  geo_address?: string | null;
};

function DeparturePoint({ tenant, semNumero, onChanged }: { tenant?: DepartureTenant; semNumero: boolean; onChanged: () => void }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<null | "search" | "gps" | "clear">(null);
  const manual = !!tenant?.geo_manual && tenant?.geo_lat != null && tenant?.geo_lng != null;
  const usesKm = tenant?.delivery_mode === "km";

  const run = async (kind: "search" | "gps" | "clear", fn: () => Promise<{ ok: boolean; message?: string }>, okMsg: string) => {
    setBusy(kind);
    try {
      const r = await fn();
      if (r.ok) { toast.success(okMsg); setQuery(""); onChanged(); }
      else toast.error(r.message || "Não foi possível salvar o local.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar o local.");
    } finally {
      setBusy(null);
    }
  };

  const useGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("Seu aparelho não permite descobrir a localização.");
      return;
    }
    setBusy("gps");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(null);
        void run("gps", () => setStoreDeparturePoint({ data: { action: "coords", lat: pos.coords.latitude, lng: pos.coords.longitude } }), "Local de saída salvo");
      },
      (err) => {
        setBusy(null);
        toast.error(err.code === 1 ? "Permita o acesso à localização no navegador e tente de novo." : "Não conseguimos pegar sua localização agora.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <div className="rounded-xl border border-dashed p-3 space-y-3">
      <div>
        <Label>Local de saída das entregas <span className="font-normal text-muted-foreground">(opcional)</span></Label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Para lojas sem endereço fixo (ex.: trailer). A taxa por KM passa a medir a distância a partir deste ponto.
        </p>
      </div>

      {usesKm && semNumero && !manual && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Sem número, a distância pode ficar imprecisa. Defina o local de saída.
        </div>
      )}

      {manual ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2 text-sm">
          <MapPin className="h-4 w-4 text-primary" />
          <span className="font-medium">Ponto definido por você</span>
          {tenant?.geo_address && <span className="text-muted-foreground">· {tenant.geo_address}</span>}
          <a
            href={`https://www.google.com/maps?q=${tenant?.geo_lat},${tenant?.geo_lng}`}
            target="_blank" rel="noreferrer"
            className="ml-auto text-xs font-medium text-primary underline"
          >
            Conferir no mapa
          </a>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Hoje a medição usa o endereço cadastrado acima.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Input
          className="min-w-[200px] flex-1"
          placeholder="Buscar local (praça, ponto conhecido ou endereço)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && query.trim().length >= 3) { e.preventDefault(); void run("search", () => setStoreDeparturePoint({ data: { action: "search", query: query.trim() } }), "Local de saída salvo"); } }}
        />
        <Button type="button" variant="outline" disabled={busy !== null || query.trim().length < 3}
          onClick={() => run("search", () => setStoreDeparturePoint({ data: { action: "search", query: query.trim() } }), "Local de saída salvo")}>
          {busy === "search" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}Buscar
        </Button>
        <Button type="button" variant="outline" disabled={busy !== null} onClick={useGps}>
          {busy === "gps" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="mr-1.5 h-4 w-4" />}Usar minha localização atual
        </Button>
        {manual && (
          <Button type="button" variant="ghost" disabled={busy !== null}
            onClick={() => run("clear", () => setStoreDeparturePoint({ data: { action: "clear" } }), "Voltamos a usar o endereço cadastrado")}>
            {busy === "clear" && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Voltar para o endereço
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">O local de saída é salvo na hora, sem precisar clicar em "Salvar Configurações".</p>
    </div>
  );
}

function SettingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["my-tenant"],
    queryFn: () => getMyTenant(),
  });
  const tenant = data?.tenant;

  const [onboarding, setOnboarding] = useState(false);
  const [nextStepOpen, setNextStepOpen] = useState(false);
  const [printersOpen, setPrintersOpen] = useState(false);
  const [qzGuideOpen, setQzGuideOpen] = useState(false);
  const [retryingQz, setRetryingQz] = useState(false);

  const tenantId = (tenant as { id?: string } | null | undefined)?.id;
  const wizardSeenKey = tenantId ? `qz:wizard-seen:${tenantId}` : "qz:wizard-seen:default";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("onboarding") === "1") setOnboarding(true);
  }, []);

  // Auto-exibição inteligente: se o QZ Tray já estiver 100% funcional, pula o tutorial e libera o modal de impressoras
  useEffect(() => {
    if (typeof window === "undefined" || !tenantId) return;
    let active = true;
    checkQzStatusAndTrust().then((status) => {
      if (!active) return;
      if (status.ok && !status.prompted) {
        markWizardSeen();
      } else {
        const seen = window.localStorage.getItem(wizardSeenKey);
        if (!seen) {
          setQzGuideOpen(true);
        }
      }
    });
    return () => { active = false; };
  }, [tenantId, wizardSeenKey]);

  const markWizardSeen = () => {
    if (typeof window !== "undefined" && tenantId) {
      window.localStorage.setItem(wizardSeenKey, "1");
    }
  };

  const handleOpenPrinterConfig = async () => {
    setRetryingQz(true);
    try {
      const status = await checkQzStatusAndTrust();
      if (status.ok && !status.prompted) {
        markWizardSeen();
        setPrintersOpen(true);
      } else {
        setQzGuideOpen(true);
      }
    } finally {
      setRetryingQz(false);
    }
  };

  const handleRetryQz = async () => {
    setRetryingQz(true);
    try {
      const status = await checkQzStatusAndTrust();
      if (status.ok && !status.prompted) {
        markWizardSeen();
        toast.success(`QZ Tray reconhecido e validado! ${status.printersCount} impressora(s) encontrada(s).`);
        setQzGuideOpen(false);
        setPrintersOpen(true);
      } else if (status.reason === "untrusted" || status.prompted) {
        toast.error("O QZ Tray está aberto, mas o certificado cert.pem ainda não foi aplicado ou foi recusado. Baixe o cert.pem (Passo 1) e execute o auto-configurador.");
      } else if (status.reason === "server_unconfigured") {
        toast.error("Certificado do QZ Tray não configurado no servidor.");
      } else {
        toast.error("QZ Tray ainda não foi detectado em execução no computador. Verifique se ele está instalado e aberto.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao conectar ao QZ Tray");
    } finally {
      setRetryingQz(false);
    }
  };


  const [form, setForm] = useState<FormState>({
    name: "", whatsapp: "", description: "", address: "", address_number: "", address_reference: "", neighborhood: "", cep: "", document: "", city: "", state: "",
    delivery_fee: 0, min_order: 0, prep_time: "", delivery_time_min: "", delivery_time_max: "", takeout_time_min: "", takeout_time_max: "", pos_paper_width: "80mm",
    hours_schedule: defaultSchedule(),
    accepts_delivery: true, accepts_takeout: true, accepts_dinein: true,
    pickup_locations: [],
    scheduling_enabled: false, scheduling_slot_minutes: 10, scheduling_days_ahead: 7,
    business_types: [],
  });

  useEffect(() => {
    if (!tenant) return;
    const t = tenant as typeof tenant & {
      pos_paper_width?: string;
      hours_schedule?: unknown;
      accepts_delivery?: boolean;
      accepts_takeout?: boolean;
      accepts_dinein?: boolean;
      pickup_locations?: unknown;
      scheduling_enabled?: boolean | null;
      scheduling_slot_minutes?: number | null;
      scheduling_days_ahead?: number | null;
      business_types?: string[];
    };
    const sched = normalizeSchedule(t.hours_schedule);
    setForm({
      name: tenant.name ?? "",
      whatsapp: maskPhone(tenant.whatsapp ?? ""),
      description: tenant.description ?? "",
      address: tenant.address ?? "",
      address_number: (tenant as { address_number?: string | null }).address_number ?? "",
      address_reference: (tenant as { address_reference?: string | null }).address_reference ?? "",
      neighborhood: tenant.neighborhood ?? "",
      cep: tenant.cep ?? "",
      document: tenant.document ?? "",
      city: tenant.city ?? "",
      state: tenant.state ?? "",
      delivery_fee: Number(tenant.delivery_fee ?? 0),
      min_order: Number(tenant.min_order ?? 0),
      prep_time: tenant.prep_time ?? "",
      delivery_time_min: tenant.delivery_time_min != null ? String(tenant.delivery_time_min) : "",
      delivery_time_max: tenant.delivery_time_max != null ? String(tenant.delivery_time_max) : "",
      takeout_time_min: tenant.takeout_time_min != null ? String(tenant.takeout_time_min) : "",
      takeout_time_max: tenant.takeout_time_max != null ? String(tenant.takeout_time_max) : "",
      pos_paper_width: (t.pos_paper_width === "55mm" ? "55mm" : "80mm"),
      hours_schedule: sched.some((d) => d.enabled) ? sched : defaultSchedule(),
      accepts_delivery: t.accepts_delivery ?? true,
      accepts_takeout: t.accepts_takeout ?? true,
      accepts_dinein: t.accepts_dinein ?? true,
      pickup_locations: normalizePickupLocations(t.pickup_locations),
      scheduling_enabled: !!t.scheduling_enabled,
      scheduling_slot_minutes: t.scheduling_slot_minutes ?? 10,
      scheduling_days_ahead: t.scheduling_days_ahead ?? 7,
      business_types: (t.business_types ?? []) as BusinessType[],
    });
  }, [tenant]);


  const { data: catsData } = useQuery({ queryKey: ["my-categories"], queryFn: () => listMyCategories() });
  const { data: prodsData } = useQuery({ queryKey: ["my-products"], queryFn: () => listMyProducts() });
  const hasMenu =
    ((catsData as { categories?: unknown[] } | undefined)?.categories?.length ?? 0) > 0 ||
    ((prodsData as { products?: unknown[] } | undefined)?.products?.length ?? 0) > 0;

  const saveMut = useMutation({
    mutationFn: () => {
      const num = (s: string) => {
        const n = parseInt(s, 10);
        return Number.isFinite(n) && n > 0 ? n : null;
      };
      const pair = (label: string, a: string, b: string) => {
        let min = num(a), max = num(b);
        if (min == null && max != null) min = max;
        if (max == null && min != null) max = min;
        if (min != null && max != null) {
          if (min > 600 || max > 600) throw new Error(`${label}: máximo de 600 minutos.`);
          if (max < min) throw new Error(`${label}: o "até" deve ser maior ou igual ao "de".`);
        }
        return [min, max] as const;
      };
      const { delivery_time_min, delivery_time_max, takeout_time_min, takeout_time_max, ...rest } = form;
      const [dMin, dMax] = pair("Tempo de delivery", delivery_time_min, delivery_time_max);
      const [tMin, tMax] = pair("Tempo de retirada", takeout_time_min, takeout_time_max);
      const cleanedPickupLocations = rest.pickup_locations
        .map((loc) => ({
          id: loc.id,
          name: loc.name.trim(),
          address: loc.address.trim(),
          reference: loc.reference?.trim() || null,
          active: loc.active,
        }))
        .filter((loc) => loc.name.length > 0 && loc.address.length > 0);
      return updateMyTenant({ data: {
        ...rest,
        pickup_locations: cleanedPickupLocations,
        scheduling_enabled: rest.accepts_takeout ? rest.scheduling_enabled : false,
        whatsapp: stripBrazilDdi(rest.whatsapp),
        delivery_time_min: dMin, delivery_time_max: dMax,
        takeout_time_min: tMin, takeout_time_max: tMax,
      } });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-tenant"] });
      toast.success("Configurações salvas");
      if (!hasMenu) setNextStepOpen(true);
    },
    onError: (e: Error) => toast.error(e.message),
  });


  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  // Busca de endereço pelo CEP (mesma lógica do checkout): debounce + cancelamento.
  const cepTouched = useRef(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  useEffect(() => {
    const digits = form.cep.replace(/\D/g, "");
    if (!cepTouched.current || digits.length !== 8) {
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
        setForm((prev) => {
          return {
            ...prev,
            address: r.logradouro || prev.address,
            neighborhood: r.bairro || prev.neighborhood,
            city: r.localidade || prev.city,
            state: r.uf || prev.state,
          };
        });
      } else if (res.status === "empty") {
        setCepError("CEP não encontrado");
      } else if (res.status === "error") {
        setCepError("Falha ao buscar CEP. Preencha manualmente.");
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [form.cep]);

  const publicLink = tenant?.slug ? `https://menuzin.app/${tenant.slug}` : "";

  return (
    <AdminLayout
      title="Configurações"
      action={
        <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending || !tenant}>
          {saveMut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Salvar Configurações
        </Button>

      }
    >
      {onboarding && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-orange-100/40 p-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <PartyPopper className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="font-semibold">Bem-vindo(a) ao Menuzin!</p>
            <p className="text-sm text-muted-foreground">
              Complete os dados da sua loja aqui embaixo e clique em <strong>Salvar</strong>. Depois vamos montar seu cardápio.
            </p>
          </div>
        </div>
      )}
      {isLoading ? (
        <div className="grid place-items-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <Card><CardContent className="p-4">
          <Tabs defaultValue="dados">
            <TabsList className="flex flex-wrap h-auto">
              <TabsTrigger value="dados">Dados</TabsTrigger>
              <TabsTrigger value="horarios">Horários</TabsTrigger>
              <TabsTrigger value="pagamento">Pagamento</TabsTrigger>
              <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
              <TabsTrigger value="impressora">Impressora</TabsTrigger>
              {!isHidden("whatsappApi") && <TabsTrigger value="whatsapp">
                WhatsApp API <Badge variant="secondary" className="ml-1.5 text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">Desabilitado</Badge>
              </TabsTrigger>}
              <TabsTrigger value="entrega">Entrega e Retirada</TabsTrigger>
              {!isHidden("social") && <TabsTrigger value="redes">Redes sociais</TabsTrigger>}
              <TabsTrigger value="link">Link público</TabsTrigger>
            </TabsList>

            <TabsContent value="dados" className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2 space-y-4">
                <h3 className="text-sm font-bold">Identificação</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div><Label>Nome da loja</Label><Input value={form.name} onChange={(e) => set("name", e.target.value)} className="mt-1.5" /></div>
              <div>
                <Label>WhatsApp</Label>
                <div className="mt-1.5 flex">
                  <span className="inline-flex items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground">+55</span>
                  <Input
                    value={form.whatsapp}
                    onChange={(e) => set("whatsapp", maskPhone(e.target.value))}
                    placeholder="(86) 99999-9999"
                    inputMode="tel"
                    maxLength={15}
                    className="rounded-l-none"
                  />
                </div>
              </div>
                  <div>
                    <Label>Documento (CNPJ/CPF)</Label>
                    <Input value={form.document} onChange={(e) => set("document", formatCnpjCpf(e.target.value))} placeholder="00.000.000/0001-00" className="mt-1.5" maxLength={18} />
                  </div>
                  <div className="md:col-span-2"><Label>Descrição</Label><Textarea value={form.description} onChange={(e) => set("description", e.target.value)} className="mt-1.5" /></div>
                </div>
              </div>
              <div className="md:col-span-2 space-y-4 border-t pt-6">
                <h3 className="text-sm font-bold">Endereço da loja</h3>
                <div className="grid grid-cols-6 gap-4">
                  <div className="col-span-6 md:col-span-2">
              <div>
                <Label>CEP</Label>
                <div className="mt-1.5 relative">
                  <Input
                    value={form.cep}
                    onChange={(e) => {
                      cepTouched.current = true;
                      set("cep", formatCep(e.target.value));
                    }}
                    placeholder="00000-000"
                    maxLength={9}
                    inputMode="numeric"
                  />
                  {cepLoading && (
                    <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                </div>
                {cepError && <p className="mt-1 text-xs text-destructive">{cepError}</p>}
              </div>
                  </div>
                  <div className="hidden md:col-span-4 md:block" />
                  <div className="col-span-4 md:col-span-5"><Label>Rua / Logradouro</Label><Input value={form.address} onChange={(e) => set("address", e.target.value)} className="mt-1.5" /></div>
                  <div className="col-span-2 md:col-span-1">
                    <Label>Nº</Label>
                    <Input value={form.address_number} onChange={(e) => set("address_number", e.target.value)} placeholder="123" className="mt-1.5" maxLength={20} />
                    <label className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <input type="checkbox" checked={form.address_number === "S/N"} onChange={(e) => set("address_number", e.target.checked ? "S/N" : "")} />
                      S/N
                    </label>
                  </div>
                  <div className="col-span-6 md:col-span-3"><Label>Bairro</Label><Input value={form.neighborhood} onChange={(e) => set("neighborhood", e.target.value)} className="mt-1.5" /></div>
                  <div className="col-span-4 md:col-span-2"><Label>Cidade</Label><Input value={form.city} onChange={(e) => set("city", e.target.value)} className="mt-1.5" /></div>
                  <div className="col-span-2 md:col-span-1"><Label>UF</Label><Input value={form.state} onChange={(e) => set("state", e.target.value.toUpperCase().slice(0, 2))} className="mt-1.5" maxLength={2} /></div>
                  <div className="col-span-6"><Label>Ponto de referência <span className="font-normal text-muted-foreground">(opcional)</span></Label><Input value={form.address_reference} onChange={(e) => set("address_reference", e.target.value)} placeholder="Ex.: ao lado da farmácia" className="mt-1.5" maxLength={200} /></div>
                  <div className="col-span-6">
                    <DeparturePoint
                      tenant={tenant as unknown as DepartureTenant | undefined}
                      semNumero={form.address_number.trim().toUpperCase() === "S/N"}
                      onChanged={() => qc.invalidateQueries({ queryKey: ["my-tenant"] })}
                    />
                  </div>
                </div>
              </div>
              <div className="md:col-span-2">
                <Label>Tipo de negócio</Label>
                <p className="mb-2 mt-0.5 text-xs text-muted-foreground">
                  Define como sua loja aparece no Guia Menuzin. Selecionar <strong>Pizzaria</strong> habilita categorias de Pizza e Oferta do Dia.
                </p>
                <BusinessTypesField
                  value={form.business_types}
                  onChange={(v) => set("business_types", v)}
                  max={5}
                />
              </div>
              <div className="md:col-span-2">
                <AdminAccountCard />
              </div>
            </TabsContent>

            <TabsContent value="horarios" className="mt-6 space-y-3">
              <p className="text-xs text-muted-foreground">
                Horário no fuso de Brasília. Quando o toggle do cabeçalho está em
                <strong> Auto</strong>, a loja abre e fecha sozinha conforme estes
                horários.
              </p>
              {WEEKDAY_ORDER.map((w) => {
                const day =
                  form.hours_schedule.find((d) => d.weekday === w) ??
                  { weekday: w, enabled: false, open: "18:00", close: "23:00" };
                const update = (patch: Partial<typeof day>) => {
                  setForm((p) => ({
                    ...p,
                    hours_schedule: WEEKDAY_ORDER.map((wd) => {
                      const existing =
                        p.hours_schedule.find((d) => d.weekday === wd) ??
                        { weekday: wd, enabled: false, open: "18:00", close: "23:00" };
                      return wd === w ? { ...existing, ...patch } : existing;
                    }),
                  }));
                };
                return (
                  <div
                    key={w}
                    className="grid items-center gap-3 rounded-xl border p-3 sm:grid-cols-[120px_auto_1fr_1fr]"
                  >
                    <span className="font-medium">{WEEKDAY_LABELS[w as WeekdayCode]}</span>
                    <Switch
                      checked={day.enabled}
                      onCheckedChange={(v) => update({ enabled: !!v })}
                    />
                    <Input
                      type="time"
                      value={day.open}
                      disabled={!day.enabled}
                      onChange={(e) => update({ open: e.target.value })}
                    />
                    <Input
                      type="time"
                      value={day.close}
                      disabled={!day.enabled}
                      onChange={(e) => update({ close: e.target.value })}
                    />
                  </div>
                );
              })}
            </TabsContent>


            <TabsContent value="pagamento" className="mt-6 space-y-4">
              <div className="max-w-2xl mx-auto text-center space-y-4 py-4">
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Conecte sua conta do <strong>Mercado Pago</strong> com checkout transparente e configure métodos manuais (Pix, dinheiro e cartão na entrega).
                </p>
                <div className="pt-2">
                  <Button asChild className="h-11 px-6 rounded-xl font-semibold">
                    <Link to="/admin/configuracoes/pagamentos">Configurar pagamentos</Link>
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="pedidos" className="mt-6 space-y-4">
              <div className="max-w-2xl mx-auto text-center space-y-4 py-4">
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Configure alertas sonoros e notificações em tempo real para não perder nenhum pedido novo.
                </p>
                <div className="pt-2">
                  <Button asChild className="h-11 px-6 rounded-xl font-semibold">
                    <Link to="/admin/configuracoes/pedidos">Configurar alertas</Link>
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="impressora" className="mt-6 space-y-4">
              <div className="max-w-2xl mx-auto text-center space-y-4 py-4">
                <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Configure sua impressora térmica não fiscal (55mm ou 80mm),
                  Bluetooth, USB ou rede, com perfis ESC/POS para mini impressoras e modelos ELGIN i8/i9.
                </p>
                <div className="pt-2">
                  <Button
                    className="h-11 px-8 rounded-full font-semibold bg-[#F95716] hover:bg-[#e04b0f] text-white shadow-sm transition-all text-sm sm:text-base"
                    onClick={handleOpenPrinterConfig}
                    disabled={retryingQz}
                  >
                    {retryingQz ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    Configurar impressora
                  </Button>
                </div>
                <QzInstallGuide
                  open={qzGuideOpen}
                  onOpenChange={(v) => {
                    setQzGuideOpen(v);
                    if (!v) markWizardSeen();
                  }}
                  onRetry={handleRetryQz}
                  retrying={retryingQz}
                />
                <PrinterConfigModal open={printersOpen} onOpenChange={setPrintersOpen} />
              </div>
            </TabsContent>

            <TabsContent value="whatsapp" className="mt-6 space-y-4">
              <div className="max-w-xl mx-auto text-center space-y-4 py-8 rounded-2xl border border-dashed bg-muted/20 p-6">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-base text-foreground">Módulo Temporariamente Desabilitado</h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                    A integração com a <strong>WhatsApp API (Evolution API)</strong> foi desabilitada temporariamente para manutenção preventiva e melhorias de servidor.
                  </p>
                </div>
                <div className="pt-2 flex flex-col items-center gap-2">
                  <Badge variant="outline" className="border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/5 px-3 py-1 text-xs font-semibold">
                    Status: Desabilitado Provisoriamente
                  </Badge>
                  <Button asChild variant="outline" size="sm" className="mt-2 text-xs rounded-xl">
                    <Link to={"/admin/configuracoes/whatsapp" as never}>Ver Detalhes do Status</Link>
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="entrega" className="mt-6 grid gap-3 md:grid-cols-2">
              <Row label="Aceita entrega" value={form.accepts_delivery} onChange={(v) => set("accepts_delivery", v)} />
              <Row
                label="Aceita retirada"
                value={form.accepts_takeout}
                onChange={(v) => {
                  setForm((prev) => ({
                    ...prev,
                    accepts_takeout: v,
                    scheduling_enabled: v ? prev.scheduling_enabled : false,
                  }));
                }}
              />
              <Row label="Aceita consumo no local" value={form.accepts_dinein} onChange={(v) => set("accepts_dinein", v)} />
              <div>
                <Label>Pedido mínimo</Label>
                <CurrencyInput value={form.min_order} onChange={(v) => set("min_order", v)} className="mt-1.5" />
              </div>
              {([
                ["Tempo médio Delivery", "delivery_time_min", "delivery_time_max", "40", "75"],
                ["Tempo médio Retirada", "takeout_time_min", "takeout_time_max", "15", "30"],
              ] as const).map(([label, kMin, kMax, phMin, phMax]) => (
                <div key={kMin}>
                  <Label>{label}</Label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">de</span>
                    <Input type="number" inputMode="numeric" min={1} max={600} placeholder={phMin}
                      value={form[kMin]} onChange={(e) => set(kMin, e.target.value)} className="w-20" />
                    <span className="text-sm text-muted-foreground">a</span>
                    <Input type="number" inputMode="numeric" min={1} max={600} placeholder={phMax}
                      value={form[kMax]} onChange={(e) => set(kMax, e.target.value)} className="w-20" />
                    <span className="text-sm text-muted-foreground">min</span>
                  </div>
                </div>
              ))}

              {(form.accepts_takeout || form.accepts_dinein) && (
                <div className="md:col-span-2 mt-2 rounded-2xl border bg-muted/15 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <StoreIcon className="h-4 w-4 text-primary" />
                        <h3 className="text-sm font-bold text-foreground">
                          Endereços de retirada e consumo no local (Matriz / Filiais)
                        </h3>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Cadastre 2 ou mais unidades para que o cliente escolha onde retirar ou consumir. A unidade selecionada aparece em destaque no painel de pedidos e na comanda da cozinha.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {form.pickup_locations.length === 0 && form.address.trim() && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          onClick={() => {
                            const fullAddr = [
                              form.address.trim(),
                              form.address_number.trim() ? `nº ${form.address_number.trim()}` : "",
                              form.neighborhood.trim(),
                            ].filter(Boolean).join(", ");
                            set("pickup_locations", [
                              {
                                id: crypto.randomUUID(),
                                name: "Matriz",
                                address: fullAddr,
                                reference: form.address_reference.trim() || null,
                                active: true,
                              },
                            ]);
                          }}
                        >
                          Usar endereço da loja como Matriz
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs gap-1"
                        onClick={() =>
                          set("pickup_locations", [
                            ...form.pickup_locations,
                            {
                              id: crypto.randomUUID(),
                              name: form.pickup_locations.length === 0 ? "Matriz" : `Filial ${form.pickup_locations.length}`,
                              address: "",
                              reference: null,
                              active: true,
                            },
                          ])
                        }
                      >
                        <Plus className="h-3.5 w-3.5" /> Adicionar unidade
                      </Button>
                    </div>
                  </div>

                  {form.pickup_locations.length === 0 ? (
                    <p className="rounded-xl border border-dashed bg-background px-3 py-3 text-xs text-muted-foreground">
                      Nenhuma unidade adicional cadastrada — o cardápio usa o endereço principal da loja automaticamente.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {form.pickup_locations.map((loc, idx) => (
                        <div
                          key={loc.id}
                          className={`rounded-xl border bg-background p-3 space-y-2.5 transition-opacity ${
                            loc.active ? "" : "opacity-65"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                              Unidade {idx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-muted-foreground">
                                  {loc.active ? "Ativa" : "Inativa"}
                                </span>
                                <Switch
                                  checked={loc.active}
                                  onCheckedChange={(checked) =>
                                    set(
                                      "pickup_locations",
                                      form.pickup_locations.map((item) =>
                                        item.id === loc.id ? { ...item, active: checked } : item,
                                      ),
                                    )
                                  }
                                />
                              </div>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                title="Remover unidade"
                                onClick={() =>
                                  set(
                                    "pickup_locations",
                                    form.pickup_locations.filter((item) => item.id !== loc.id),
                                  )
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                          <div className="grid gap-2.5 md:grid-cols-[200px_1fr]">
                            <div>
                              <Label className="text-xs">Nome da unidade *</Label>
                              <Input
                                value={loc.name}
                                onChange={(e) =>
                                  set(
                                    "pickup_locations",
                                    form.pickup_locations.map((item) =>
                                      item.id === loc.id ? { ...item, name: e.target.value } : item,
                                    ),
                                  )
                                }
                                placeholder="Ex.: Matriz, Filial Centro"
                                className="mt-1 h-9 text-xs"
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Endereço completo *</Label>
                              <Input
                                value={loc.address}
                                onChange={(e) =>
                                  set(
                                    "pickup_locations",
                                    form.pickup_locations.map((item) =>
                                      item.id === loc.id ? { ...item, address: e.target.value } : item,
                                    ),
                                  )
                                }
                                placeholder="Ex.: Av. Dr. João Silva Filho, Quadra F, 04"
                                className="mt-1 h-9 text-xs"
                              />
                            </div>
                          </div>
                          <div>
                            <Label className="text-xs">Ponto de referência (opcional)</Label>
                            <Input
                              value={loc.reference ?? ""}
                              onChange={(e) =>
                                set(
                                  "pickup_locations",
                                  form.pickup_locations.map((item) =>
                                    item.id === loc.id ? { ...item, reference: e.target.value || null } : item,
                                  ),
                                )
                              }
                              placeholder="Ex.: Próximo à praça central"
                              className="mt-1 h-9 text-xs"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {form.accepts_takeout && (
                <div className="md:col-span-2 mt-2 rounded-2xl border border-primary/25 bg-primary/5 p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-5 w-5 text-primary" />
                        <h3 className="text-sm font-bold text-foreground">Pedidos agendados</h3>
                        <Badge variant="secondary" className="text-[10px]">Somente Retirada</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground max-w-xl">
                        O cliente escolhe o dia e a faixa de horário para <strong>retirar</strong> o pedido na loja, inclusive com a loja fechada. Os horários seguem o seu horário de funcionamento.
                      </p>
                    </div>
                    <Switch
                      id="sched-on"
                      checked={form.scheduling_enabled}
                      onCheckedChange={(v) => set("scheduling_enabled", v)}
                    />
                  </div>
                  {form.scheduling_enabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-primary/15">
                      <div>
                        <Label className="text-xs">Intervalo entre horários</Label>
                        <select
                          value={form.scheduling_slot_minutes}
                          onChange={(e) => set("scheduling_slot_minutes", Number(e.target.value))}
                          className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
                        >
                          {[10, 15, 20, 30, 60].map((n) => (
                            <option key={n} value={n}>{n} min</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label className="text-xs">Dias à frente</Label>
                        <select
                          value={form.scheduling_days_ahead}
                          onChange={(e) => set("scheduling_days_ahead", Number(e.target.value))}
                          className="mt-1.5 h-10 w-full rounded-md border bg-background px-3 text-sm"
                        >
                          {[0, 1, 2, 3, 5, 7, 14].map((n) => (
                            <option key={n} value={n}>{n === 0 ? "Só hoje" : `${n} dias`}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="redes" className="mt-6 grid gap-3 md:grid-cols-2">
              <div><Label>Instagram</Label><Input placeholder="@suamarca" className="mt-1.5" /></div>
              <div><Label>Facebook</Label><Input placeholder="/suamarca" className="mt-1.5" /></div>
            </TabsContent>

            <TabsContent value="link" className="mt-6 space-y-4">
              <div>
                <Label>Link público da sua loja</Label>
                <div className="mt-1.5 flex gap-2">
                  <Input readOnly value={publicLink} />
                  <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(publicLink); toast.success("Copiado"); }}>Copiar</Button>
                </div>
              </div>
              <QrCodeCard url={publicLink} slug={tenant?.slug ?? "menuzin"} />
            </TabsContent>

          </Tabs>
        </CardContent></Card>
      )}

      <Dialog open={nextStepOpen} onOpenChange={setNextStepOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Rocket className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center">Loja configurada!</DialogTitle>
            <DialogDescription className="text-center">
              Agora vamos cadastrar seus primeiros produtos com o assistente guiado.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:flex-col sm:gap-2 sm:space-x-0">
            <Button
              className="w-full gap-2"
              onClick={() => {
                setNextStepOpen(false);
                window.location.href = "/admin/cardapio/novo?onboarding=1";
              }}
            >
              <PartyPopper className="h-4 w-4" /> Montar meu cardápio agora
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" className="w-full" onClick={() => setNextStepOpen(false)}>
              Fazer isso depois
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

function Row({ label, value, onChange }: { label: string; value: boolean; onChange?: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border p-3">
      <Label>{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}

function AdminAccountCard() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["my-admin-account"],
    queryFn: () => getMyAdminAccount(),
  });
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  useEffect(() => {
    if (!data) return;
    setFullName(data.full_name ?? "");
    setEmail(data.email ?? "");
  }, [data]);

  const mut = useMutation({
    mutationFn: () => {
      const payload: { full_name?: string; email?: string; new_password?: string } = {};
      if (fullName && fullName !== (data?.full_name ?? "")) payload.full_name = fullName;
      if (email && email !== (data?.email ?? "")) payload.email = email;
      if (pw) payload.new_password = pw;
      if (Object.keys(payload).length === 0) throw new Error("Nada para atualizar.");
      return updateMyAdminAccount({ data: payload });
    },
    onSuccess: () => {
      toast.success("Dados do administrador atualizados.");
      setPw("");
      qc.invalidateQueries({ queryKey: ["my-admin-account"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="rounded-2xl border bg-card p-4 mt-2">
      <div className="mb-3">
        <h3 className="text-base font-bold">Dados do administrador</h3>
        <p className="text-xs text-muted-foreground">
          Atualize o nome, e-mail de acesso e senha do seu usuário.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label>Nome completo</Label>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label>E-mail de acesso</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5" />
        </div>
        <div className="md:col-span-2">
          <Label>Nova senha (opcional)</Label>
          <Input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="Deixe em branco para manter a atual"
            className="mt-1.5"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Mín. 8 caracteres, com maiúscula, minúscula, número e caractere especial.
          </p>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
          {mut.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Salvar dados do administrador
        </Button>
      </div>
    </div>
  );
}

function QrCodeCard({ url, slug }: { url: string; slug: string }) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    import("qrcode").then((QR) =>
      QR.toDataURL(url, { width: 512, margin: 2, color: { dark: "#0f172a", light: "#ffffff" } })
        .then((d) => { if (!cancelled) setDataUrl(d); })
        .catch(() => { if (!cancelled) setDataUrl(""); })
    );
    return () => { cancelled = true; };
  }, [url]);

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `menuzin-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const share = async () => {
    if (typeof navigator === "undefined" || !navigator.share) return;
    try {
      await navigator.share({ title: "Meu cardápio no Menuzin", text: "Confira nosso cardápio:", url });
    } catch { /* noop */ }
  };

  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="mb-3">
        <h3 className="text-base font-bold">QR Code de divulgação</h3>
        <p className="text-xs text-muted-foreground">
          Imprima ou compartilhe este QR Code. Ao escanear, o cliente é direcionado direto para o seu cardápio.
        </p>
      </div>
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div className="grid h-56 w-56 place-items-center rounded-xl border bg-white p-3">
          {dataUrl ? (
            <img src={dataUrl} alt={`QR Code do cardápio ${slug}`} className="h-full w-full object-contain" />
          ) : (
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <Button onClick={download} disabled={!dataUrl} className="gap-2">
            <Download className="h-4 w-4" /> Baixar PNG
          </Button>
          {canShare && (
            <Button variant="outline" onClick={share} className="gap-2">
              <Share2 className="h-4 w-4" /> Compartilhar
            </Button>
          )}
          <p className="text-xs text-muted-foreground">
            Dica: cole o QR Code em cardápios impressos, embalagens, adesivos de mesa e vitrine.
          </p>
        </div>
      </div>
    </div>
  );
}


