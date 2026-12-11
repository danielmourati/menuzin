-- ============================================================================
-- Migration: Múltiplas unidades / endereços de retirada e consumo no local
-- Ex.: Matriz e Filial (configurável por loja na aba Entrega e Retirada)
-- ============================================================================

ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS pickup_locations jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS pickup_location jsonb;
