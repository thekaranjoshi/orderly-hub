-- Phase 1: allow orders to be created without an address when
-- VITE_REQUIRE_ADDRESS=false in the frontend.

alter table public.orders
  alter column address_id drop not null;

comment on column public.orders.address_id is
  'Optional delivery address. Null when address collection is disabled.';
