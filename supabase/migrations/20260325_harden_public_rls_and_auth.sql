create or replace function public.current_app_phone()
returns text
language sql
stable
as $$
  select
    case
      when auth.jwt() ->> 'phone' is null then null
      else
        case
          when length(regexp_replace(auth.jwt() ->> 'phone', '\D', '', 'g')) = 12
            and left(regexp_replace(auth.jwt() ->> 'phone', '\D', '', 'g'), 2) = '91'
            then right(regexp_replace(auth.jwt() ->> 'phone', '\D', '', 'g'), 10)
          else regexp_replace(auth.jwt() ->> 'phone', '\D', '', 'g')
        end
    end
$$;

create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id
  from public.profiles p
  where regexp_replace(coalesce(p.phone, ''), '\D', '', 'g') = public.current_app_phone()
  limit 1
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.role
  from public.profiles p
  where regexp_replace(coalesce(p.phone, ''), '\D', '', 'g') = public.current_app_phone()
  limit 1
$$;

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_messages enable row level security;
alter table public.products enable row level security;

drop policy if exists "profiles_select_access" on public.profiles;
drop policy if exists "profiles_insert_access" on public.profiles;
drop policy if exists "profiles_update_access" on public.profiles;
drop policy if exists "profiles_delete_access" on public.profiles;

drop policy if exists "addresses_select_access" on public.addresses;
drop policy if exists "addresses_insert_access" on public.addresses;
drop policy if exists "addresses_update_access" on public.addresses;
drop policy if exists "addresses_delete_access" on public.addresses;

drop policy if exists "orders_select_access" on public.orders;
drop policy if exists "orders_insert_access" on public.orders;
drop policy if exists "orders_update_access" on public.orders;
drop policy if exists "orders_delete_access" on public.orders;

drop policy if exists "order_items_select_access" on public.order_items;
drop policy if exists "order_items_insert_access" on public.order_items;
drop policy if exists "order_items_update_access" on public.order_items;
drop policy if exists "order_items_delete_access" on public.order_items;

drop policy if exists "order_messages_select_access" on public.order_messages;
drop policy if exists "order_messages_insert_access" on public.order_messages;
drop policy if exists "order_messages_update_access" on public.order_messages;
drop policy if exists "order_messages_delete_access" on public.order_messages;

drop policy if exists "products_select_access" on public.products;
drop policy if exists "products_insert_access" on public.products;
drop policy if exists "products_update_access" on public.products;
drop policy if exists "products_delete_access" on public.products;

create policy "profiles_select_access"
on public.profiles
for select
using (
  id = public.current_profile_id()
  or public.current_profile_role() in ('admin', 'employee')
);

create policy "profiles_insert_access"
on public.profiles
for insert
with check (
  (
    auth.role() = 'authenticated'
    and role = 'customer'
    and regexp_replace(coalesce(phone, ''), '\D', '', 'g') = public.current_app_phone()
  )
  or (
    public.current_profile_role() = 'admin'
    and role = 'customer'
  )
);

create policy "profiles_update_access"
on public.profiles
for update
using (
  id = public.current_profile_id()
  or public.current_profile_role() = 'admin'
)
with check (
  (
    id = public.current_profile_id()
    and role = 'customer'
    and regexp_replace(coalesce(phone, ''), '\D', '', 'g') = public.current_app_phone()
  )
  or public.current_profile_role() = 'admin'
);

create policy "addresses_select_access"
on public.addresses
for select
using (
  user_id = public.current_profile_id()
  or public.current_profile_role() in ('admin', 'employee')
);

create policy "addresses_insert_access"
on public.addresses
for insert
with check (
  user_id = public.current_profile_id()
  or public.current_profile_role() = 'admin'
);

create policy "addresses_update_access"
on public.addresses
for update
using (
  user_id = public.current_profile_id()
  or public.current_profile_role() = 'admin'
)
with check (
  user_id = public.current_profile_id()
  or public.current_profile_role() = 'admin'
);

create policy "addresses_delete_access"
on public.addresses
for delete
using (
  user_id = public.current_profile_id()
  or public.current_profile_role() = 'admin'
);

create policy "orders_select_access"
on public.orders
for select
using (
  user_id = public.current_profile_id()
  or public.current_profile_role() in ('admin', 'employee')
);

create policy "orders_insert_access"
on public.orders
for insert
with check (
  (
    user_id = public.current_profile_id()
    and (
      address_id is null
      or exists (
        select 1
        from public.addresses a
        where a.id = address_id
          and a.user_id = public.current_profile_id()
      )
    )
  )
  or public.current_profile_role() = 'admin'
);

create policy "orders_update_access"
on public.orders
for update
using (
  public.current_profile_role() in ('admin', 'employee')
)
with check (
  public.current_profile_role() in ('admin', 'employee')
);

create policy "order_items_select_access"
on public.order_items
for select
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (
        o.user_id = public.current_profile_id()
        or public.current_profile_role() in ('admin', 'employee')
      )
  )
);

create policy "order_items_insert_access"
on public.order_items
for insert
with check (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (
        o.user_id = public.current_profile_id()
        or public.current_profile_role() = 'admin'
      )
  )
);

create policy "order_messages_select_access"
on public.order_messages
for select
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (
        o.user_id = public.current_profile_id()
        or public.current_profile_role() in ('admin', 'employee')
      )
  )
);

create policy "order_messages_insert_access"
on public.order_messages
for insert
with check (
  sender_user_id = public.current_profile_id()
  and (
    (
      sender_role = 'customer'
      and public.current_profile_role() = 'customer'
      and exists (
        select 1
        from public.orders o
        where o.id = order_id
          and o.user_id = public.current_profile_id()
      )
    )
    or (
      sender_role = 'admin'
      and public.current_profile_role() = 'admin'
    )
  )
);

create policy "products_select_access"
on public.products
for select
using (
  auth.role() = 'authenticated'
);

create policy "products_insert_access"
on public.products
for insert
with check (
  public.current_profile_role() = 'admin'
);

create policy "products_update_access"
on public.products
for update
using (
  public.current_profile_role() = 'admin'
)
with check (
  public.current_profile_role() = 'admin'
);

create policy "products_delete_access"
on public.products
for delete
using (
  public.current_profile_role() = 'admin'
);

do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'handle_new_user'
  ) then
    alter function public.handle_new_user() set search_path = public, auth;
  end if;
end
$$;
