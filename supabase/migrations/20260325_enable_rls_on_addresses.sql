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

alter table public.addresses enable row level security;

drop policy if exists "addresses_select_access" on public.addresses;
drop policy if exists "addresses_insert_access" on public.addresses;
drop policy if exists "addresses_update_access" on public.addresses;
drop policy if exists "addresses_delete_access" on public.addresses;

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
