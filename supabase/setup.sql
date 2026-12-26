-- Orderly Hub: complete database setup for the demo.
--
-- Run this whole file in Supabase -> SQL Editor.
-- WARNING: it DELETES and recreates the app's tables, then loads sample data.
--
-- Also switch off: Authentication -> Sign In / Providers -> Email -> "Confirm email".
-- If you move to real SMS OTP (VITE_AUTH_MODE=real), turn the Email provider off completely.

-- ---------------------------------------------------------------- clean start
drop function if exists public.handle_new_user() cascade;
drop table if exists
  public.order_messages, public.order_items, public.orders, public.addresses,
  public.product_images, public.products, public.profiles cascade;
drop function if exists public.current_app_phone() cascade;
drop function if exists public.current_profile_id() cascade;
drop function if exists public.current_profile_role() cascade;
drop function if exists public.current_profile_phone() cascade;
drop function if exists public.claim_profile() cascade;
drop function if exists public.reset_demo_data() cascade;
drop function if exists public.unlink_on_phone_change() cascade;
drop function if exists public.guard_customer_order_edit() cascade;

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  phone text not null unique check (length(trim(phone)) > 0),
  role text not null check (role in ('admin', 'employee', 'customer')),
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  description text,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null check (length(trim(image_url)) > 0),
  sort_order integer not null default 0 check (sort_order >= 0 and sort_order < 5),
  created_at timestamptz not null default now(),
  unique (product_id, sort_order)
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  address_text text not null check (length(trim(address_text)) > 0),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  address_id uuid references public.addresses(id) on delete set null,
  status text not null default 'ordered'
    check (status in ('ordered', 'packed', 'dispatched', 'in_transit', 'delivered')),
  instructions text,
  comment text,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table public.order_messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  sender_role text not null check (sender_role in ('admin', 'customer')),
  message text not null check (length(trim(message)) > 0),
  created_at timestamptz not null default now()
);

create index idx_products_created_at on public.products(created_at desc);
create index idx_addresses_user_id on public.addresses(user_id);
create index idx_orders_user_id_created_at on public.orders(user_id, created_at desc);
create index idx_order_items_order_id on public.order_items(order_id);
create index idx_order_messages_order_id on public.order_messages(order_id, created_at);

-- ---------------------------------------------------------------- who is signed in
-- Phone number proven by the session: from SMS OTP, or from a demo account's address.
create function public.current_app_phone()
returns text language sql stable set search_path = public as $$
  select case
    when coalesce(auth.jwt() ->> 'phone', '') <> ''
      then right(regexp_replace(auth.jwt() ->> 'phone', '\D', '', 'g'), 10)
    when auth.jwt() ->> 'email' like '%@demo.orderlyhub.app'
      then split_part(auth.jwt() ->> 'email', '@', 1)
  end
$$;

create function public.current_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles where auth_user_id = auth.uid()
$$;

create function public.current_profile_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where auth_user_id = auth.uid()
$$;

create function public.current_profile_phone()
returns text language sql stable security definer set search_path = public as $$
  select phone from public.profiles where auth_user_id = auth.uid()
$$;

-- Links an existing profile (seeded, or created by the admin) to the user on first sign-in.
create function public.claim_profile()
returns setof public.profiles language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return;
  end if;

  update public.profiles
     set auth_user_id = auth.uid()
   where phone = public.current_app_phone()
     and auth_user_id is null
     and not exists (select 1 from public.profiles where auth_user_id = auth.uid());

  return query select * from public.profiles where auth_user_id = auth.uid();
end
$$;

revoke all on function public.claim_profile() from public, anon;
grant execute on function public.claim_profile() to authenticated;

-- A changed phone number must be linked again by whoever proves they own it.
create function public.unlink_on_phone_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.phone is distinct from old.phone then
    new.auth_user_id := null;
  end if;
  return new;
end
$$;

create trigger profiles_phone_change before update of phone on public.profiles
  for each row execute function public.unlink_on_phone_change();

-- ---------------------------------------------------------------- access rules
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_messages enable row level security;

grant select, insert, update, delete on
  public.profiles, public.products, public.product_images, public.addresses,
  public.orders, public.order_items, public.order_messages
to authenticated;
-- The keep-alive job reads with the public key; no rule below lets it see a row.
grant select on public.profiles to anon;

create policy "profiles_select" on public.profiles for select to authenticated
  using (auth_user_id = auth.uid() or public.current_profile_role() in ('admin', 'employee'));

create policy "profiles_insert" on public.profiles for insert to authenticated
  with check (
    role = 'customer' and (
      (auth_user_id = auth.uid() and phone = public.current_app_phone())
      or (public.current_profile_role() = 'admin' and auth_user_id is null)
    )
  );

create policy "profiles_update" on public.profiles for update to authenticated
  using (auth_user_id = auth.uid() or public.current_profile_role() = 'admin')
  with check (
    public.current_profile_role() = 'admin'
    or (
      auth_user_id = auth.uid()
      and role = public.current_profile_role()
      and phone = public.current_profile_phone()
    )
  );

create policy "profiles_delete" on public.profiles for delete to authenticated
  using (public.current_profile_role() = 'admin');

create policy "products_select" on public.products for select to authenticated using (true);
create policy "products_admin" on public.products for all to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

create policy "product_images_select" on public.product_images for select to authenticated using (true);
create policy "product_images_admin" on public.product_images for all to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

create policy "addresses_select" on public.addresses for select to authenticated
  using (user_id = public.current_profile_id() or public.current_profile_role() in ('admin', 'employee'));
create policy "addresses_insert" on public.addresses for insert to authenticated
  with check (user_id = public.current_profile_id() or public.current_profile_role() = 'admin');
create policy "addresses_update" on public.addresses for update to authenticated
  using (user_id = public.current_profile_id() or public.current_profile_role() = 'admin')
  with check (user_id = public.current_profile_id() or public.current_profile_role() = 'admin');
create policy "addresses_delete" on public.addresses for delete to authenticated
  using (user_id = public.current_profile_id() or public.current_profile_role() = 'admin');

-- Customers may change an order only before it is dispatched.
create policy "orders_select" on public.orders for select to authenticated
  using (user_id = public.current_profile_id() or public.current_profile_role() in ('admin', 'employee'));
create policy "orders_insert" on public.orders for insert to authenticated
  with check (
    public.current_profile_role() = 'admin'
    or (
      user_id = public.current_profile_id()
      and status = 'ordered'
      and comment is null
      and (
        address_id is null
        or exists (select 1 from public.addresses a
                    where a.id = address_id and a.user_id = public.current_profile_id())
      )
    )
  );
create policy "orders_update" on public.orders for update to authenticated
  using (
    public.current_profile_role() in ('admin', 'employee')
    or (user_id = public.current_profile_id() and status in ('ordered', 'packed'))
  )
  with check (
    public.current_profile_role() in ('admin', 'employee')
    or (
      user_id = public.current_profile_id()
      and status in ('ordered', 'packed')
      and (
        address_id is null
        or exists (select 1 from public.addresses a
                    where a.id = address_id and a.user_id = public.current_profile_id())
      )
    )
  );

-- A customer may edit an open order, but never its status or the staff comment.
create function public.guard_customer_order_edit()
returns trigger language plpgsql set search_path = public as $$
begin
  if public.current_profile_role() = 'customer'
     and (new.status is distinct from old.status or new.comment is distinct from old.comment) then
    raise exception 'Only staff can change the status or staff comment' using errcode = '42501';
  end if;
  return new;
end
$$;

create trigger orders_customer_guard before update on public.orders
  for each row execute function public.guard_customer_order_edit();

create policy "orders_delete" on public.orders for delete to authenticated
  using (
    public.current_profile_role() = 'admin'
    or (user_id = public.current_profile_id() and status in ('ordered', 'packed'))
  );

create policy "order_items_select" on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
     where o.id = order_id
       and (o.user_id = public.current_profile_id() or public.current_profile_role() in ('admin', 'employee'))
  ));
create policy "order_items_write" on public.order_items for all to authenticated
  using (exists (
    select 1 from public.orders o
     where o.id = order_id
       and (public.current_profile_role() = 'admin'
            or (o.user_id = public.current_profile_id() and o.status in ('ordered', 'packed')))
  ))
  with check (exists (
    select 1 from public.orders o
     where o.id = order_id
       and (public.current_profile_role() = 'admin'
            or (o.user_id = public.current_profile_id() and o.status in ('ordered', 'packed')))
  ));

create policy "order_messages_select" on public.order_messages for select to authenticated
  using (exists (
    select 1 from public.orders o
     where o.id = order_id
       and (o.user_id = public.current_profile_id() or public.current_profile_role() in ('admin', 'employee'))
  ));
create policy "order_messages_insert" on public.order_messages for insert to authenticated
  with check (
    sender_user_id = public.current_profile_id()
    and sender_role = public.current_profile_role()
    and exists (
      select 1 from public.orders o
       where o.id = order_id
         and (o.user_id = public.current_profile_id() or public.current_profile_role() = 'admin')
    )
  );

-- ---------------------------------------------------------------- product photo storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 1048576,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read access for product images" on storage.objects;
drop policy if exists "Public upload access for product images" on storage.objects;
drop policy if exists "Public update access for product images" on storage.objects;
drop policy if exists "Public delete access for product images" on storage.objects;
drop policy if exists "Admin upload product images" on storage.objects;
drop policy if exists "Admin update product images" on storage.objects;
drop policy if exists "Admin delete product images" on storage.objects;

create policy "Public read access for product images" on storage.objects for select to public
  using (bucket_id = 'product-images');
create policy "Admin upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.current_profile_role() = 'admin');
create policy "Admin update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.current_profile_role() = 'admin')
  with check (bucket_id = 'product-images' and public.current_profile_role() = 'admin');
create policy "Admin delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.current_profile_role() = 'admin');

-- ---------------------------------------------------------------- sample data
create function public.reset_demo_data()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.order_messages where true;
  delete from public.order_items where true;
  delete from public.orders where true;
  delete from public.addresses where true;
  delete from public.product_images where true;
  delete from public.products where true;
  delete from public.profiles where true;
  -- Visitors' demo sign-ins; they are recreated on the next login.
  delete from auth.users where email like '%@demo.orderlyhub.app';

  insert into public.profiles (id, name, phone, role, created_at) values
    ('a0000000-0000-4000-8000-000000000001', 'Demo Admin',    '1000000001', 'admin',    now() - interval '90 days'),
    ('a0000000-0000-4000-8000-000000000002', 'Demo Employee', '1000000002', 'employee', now() - interval '80 days'),
    ('a0000000-0000-4000-8000-000000000003', 'Demo Customer', '1000000003', 'customer', now() - interval '60 days'),
    ('a0000000-0000-4000-8000-000000000004', 'Asha Sample',   '1000000004', 'customer', now() - interval '45 days'),
    ('a0000000-0000-4000-8000-000000000005', 'Ravi Sample',   '1000000005', 'customer', now() - interval '30 days'),
    ('a0000000-0000-4000-8000-000000000006', 'Neha Sample',   '1000000006', 'customer', now() - interval '12 days');

  insert into public.addresses (id, user_id, label, address_text, is_default) values
    ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'Office', '12 Sample Street, Demo City 000001', true),
    ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 'Home', '4 Example Lane, Demo City 000002', false),
    ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000004', 'Shop', '7 Placeholder Road, Demo City 000003', true),
    ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000005', 'Office', '21 Test Avenue, Demo City 000004', true),
    ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000006', 'Studio', '3 Mockup Square, Demo City 000005', true);

  -- More customers, so the list on Place Order is long enough to scroll.
  with added as (
    insert into public.profiles (name, phone, role, created_at)
    select t.first_name || ' Sample', (1000000006 + t.n)::text, 'customer', now() - make_interval(days => t.n::int)
    from unnest(array[
      'Amit', 'Bhavna', 'Chirag', 'Deepa', 'Esha', 'Farhan', 'Gauri', 'Harsh', 'Isha', 'Jay',
      'Kiran', 'Lata', 'Manav', 'Nisha', 'Om', 'Pooja', 'Rahul', 'Sneha', 'Tarun', 'Urvi',
      'Vikram', 'Yash', 'Zoya', 'Anita', 'Mohit'
    ]) with ordinality as t(first_name, n)
    returning id, phone
  )
  insert into public.addresses (user_id, label, address_text, is_default)
  select id, 'Office', right(phone, 2)::int || ' Sample Park, Demo City', true from added;

  insert into public.products (id, name, description, image_url, is_active, created_at) values
    ('c0000000-0000-4000-8000-000000000001', 'Ruled Notebook A5',   '200 ruled pages with a sturdy cover. Pack of 5.',       '/demo/notebook.svg',  true, now() - interval '1 day'),
    ('c0000000-0000-4000-8000-000000000002', 'Gel Pen Set',         'Smooth 0.5 mm gel pens in blue and black. Box of 20.',  '/demo/pens.svg',      true, now() - interval '2 days'),
    ('c0000000-0000-4000-8000-000000000003', 'Box File',            'Lever arch box file for A4 documents.',                 '/demo/file.svg',      true, now() - interval '3 days'),
    ('c0000000-0000-4000-8000-000000000004', 'Desktop Stapler',     'Full-strip stapler with 1000 pins included.',           '/demo/stapler.svg',   true, now() - interval '4 days'),
    ('c0000000-0000-4000-8000-000000000005', 'Sticky Notes',        'Bright 3 x 3 inch notes, 400 sheets.',                  '/demo/notes.svg',     true, now() - interval '5 days'),
    ('c0000000-0000-4000-8000-000000000006', 'Whiteboard Markers',  'Low-odour markers in four colours.',                    '/demo/markers.svg',   true, now() - interval '6 days'),
    ('c0000000-0000-4000-8000-000000000007', 'Printer Paper Ream',  'A4, 75 GSM, 500 sheets.',                               '/demo/paper.svg',     true, now() - interval '7 days'),
    ('c0000000-0000-4000-8000-000000000008', 'Desk Organiser',      'Five compartments for pens, clips and cards.',          '/demo/organiser.svg', false, now() - interval '8 days');

  insert into public.product_images (product_id, image_url, sort_order)
  select id, image_url, 0 from public.products;
  insert into public.product_images (product_id, image_url, sort_order) values
    ('c0000000-0000-4000-8000-000000000001', '/demo/notebook-open.svg', 1),
    ('c0000000-0000-4000-8000-000000000002', '/demo/pens-box.svg', 1);

  insert into public.orders (id, user_id, address_id, status, instructions, comment, created_at) values
    ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'ordered',    'Please deliver before noon.', null, now() - interval '3 hours'),
    ('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'dispatched', null, 'Sent with the morning round.', now() - interval '2 days'),
    ('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'delivered',  null, 'Received at the front desk.', now() - interval '9 days'),
    ('d0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'packed',     'Pack the paper separately.', null, now() - interval '1 day'),
    ('d0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000004', 'in_transit', null, null, now() - interval '4 days'),
    ('d0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000005', 'delivered',  null, null, now() - interval '6 days');

  insert into public.order_items (order_id, product_id, quantity) values
    ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 2),
    ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000002', 1),
    ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000007', 5),
    ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000005', 3),
    ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000004', 1),
    ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000007', 10),
    ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000003', 4),
    ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000006', 2),
    ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000001', 6);

  insert into public.order_messages (order_id, sender_user_id, sender_role, message, created_at) values
    ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'customer', 'Can you add a bill copy in the parcel?', now() - interval '2 hours'),
    ('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'admin', 'Sure, we will include it.', now() - interval '1 hour');
end
$$;

revoke all on function public.reset_demo_data() from public, anon, authenticated;
select public.reset_demo_data();
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------- nightly reset (03:00 India time)
create extension if not exists pg_cron;
select cron.schedule('orderly-hub-nightly-reset', '30 21 * * *', 'select public.reset_demo_data()');
