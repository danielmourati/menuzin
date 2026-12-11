import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveEffectiveTenantId, tryResolveEffectiveTenantId } from "@/lib/active-tenant.server";
import { RESERVED_SLUGS } from "@/lib/reserved-slugs";
import { BUSINESS_TYPES } from "@/lib/business-types";


const SlugSchema = z
  .string()
  .min(2)
  .max(60)
  .regex(/^[a-z0-9-]+$/)
  .refine((s) => !RESERVED_SLUGS.has(s), { message: "Esse endereço é reservado pelo sistema." });


export const getMyTenant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => d)
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const resolved = await tryResolveEffectiveTenantId(supabase, userId);
    if (!resolved?.tenantId) return { tenant: null };
    // Usa admin para garantir leitura mesmo quando platform_admin
    // está impersonando uma loja sem registro em user_roles.
    const { data: tenant } = await supabaseAdmin
      .from("tenants").select("*").eq("id", resolved.tenantId).maybeSingle();
    return { tenant };
  });

const CheckSlugInput = z.object({ slug: SlugSchema });
export const isSlugAvailable = createServerFn({ method: "POST" })
  .inputValidator((d) => CheckSlugInput.parse(d))
  .handler(async ({ data }) => {
    const { data: taken } = await supabaseAdmin
      .from("tenants").select("id").eq("slug", data.slug).maybeSingle();
    return { available: !taken };
  });

// ===== Update do tenant pelo dono/admin =====

const UpdateTenantInput = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(2000).optional(),
  whatsapp: z.string().min(8).max(20).optional(),
  city: z.string().max(80).optional(),
  state: z.string().max(40).optional(),
  address: z.string().max(240).optional(),
  neighborhood: z.string().max(80).optional(),
  address_number: z.string().max(20).nullable().optional(),
  address_reference: z.string().max(200).nullable().optional(),
  cep: z.string().max(20).nullable().optional(),
  document: z.string().max(30).nullable().optional(),
  prep_time: z.string().max(80).optional(),
  delivery_time_min: z.number().int().min(1).max(600).nullable().optional(),
  delivery_time_max: z.number().int().min(1).max(600).nullable().optional(),
  takeout_time_min: z.number().int().min(1).max(600).nullable().optional(),
  takeout_time_max: z.number().int().min(1).max(600).nullable().optional(),
  scheduling_enabled: z.boolean().optional(),
  scheduling_slot_minutes: z.number().int().min(5).max(120).optional(),
  scheduling_days_ahead: z.number().int().min(0).max(30).optional(),
  min_order: z.number().min(0).max(99999).optional(),
  delivery_fee: z.number().min(0).max(9999).optional(),
  hours: z.string().max(200).optional(),
  hours_schedule: z
    .array(
      z.object({
        weekday: z.number().int().min(0).max(6),
        enabled: z.boolean(),
        open: z.string().regex(/^\d{2}:\d{2}$/),
        close: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .max(7)
    .optional(),
  open_mode: z.enum(["auto", "open", "closed"]).optional(),
  open: z.boolean().optional(),
  logo_url: z.string().max(1000).nullable().optional(),
  cover_url: z.string().max(1000).nullable().optional(),
  logo_letter: z.string().max(2).optional(),
  theme_from: z.string().max(40).optional(),
  theme_to: z.string().max(40).optional(),
  social: z.record(z.string().max(40), z.string().max(200)).optional(),
  pos_paper_width: z.enum(["55mm", "80mm"]).optional(),
  accepts_delivery: z.boolean().optional(),
  accepts_takeout: z.boolean().optional(),
  accepts_dinein: z.boolean().optional(),
  pickup_locations: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        name: z.string().min(1).max(80),
        address: z.string().min(1).max(240),
        reference: z.string().max(200).nullable().optional(),
        active: z.boolean().default(true),
      }),
    )
    .max(20)
    .optional(),
  delivery_mode: z.enum(["none", "single", "neighborhood", "km"]).optional(),
  delivery_base_km: z.number().min(0).max(9999).nullable().optional(),
  delivery_fee_per_km: z.number().min(0).max(9999).nullable().optional(),
  delivery_max_km: z.number().min(0).max(9999).nullable().optional(),
  delivery_km_rounding: z.enum(["ceil", "half", "exact"]).optional(),
  delivery_free_km: z.number().min(0).max(9999).optional(),
  delivery_fee_customer_pct: z.number().min(0).max(100).optional(),
  notification_sound_url: z.string().max(2000).nullable().optional(),
  notification_sound_name: z.string().max(200).nullable().optional(),
  business_types: z.array(z.enum(BUSINESS_TYPES)).max(5).optional(),
});


export const updateMyTenant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => UpdateTenantInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { tenantId, isPlatformAdmin } = await resolveEffectiveTenantId(supabase, userId);

    if (!isPlatformAdmin) {
      const { data: roles } = await supabase
        .from("user_roles").select("role")
        .eq("user_id", userId).eq("tenant_id", tenantId);
      const allowed = new Set(["owner", "admin"]);
      if (!(roles ?? []).some((r) => allowed.has(r.role as string))) {
        throw new Error("Sem permissão para editar esta loja.");
      }
    }

    const client = isPlatformAdmin ? supabaseAdmin : supabase;
    const { error } = await client
      .from("tenants").update(data as never).eq("id", tenantId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

