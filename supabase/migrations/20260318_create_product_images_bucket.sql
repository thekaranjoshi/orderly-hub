drop policy if exists "Public read access for product images" on storage.objects;
drop policy if exists "Public upload access for product images" on storage.objects;
drop policy if exists "Public update access for product images" on storage.objects;
drop policy if exists "Public delete access for product images" on storage.objects;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  1048576,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public read access for product images"
on storage.objects
for select
to public
using (bucket_id = 'product-images');

create policy "Public upload access for product images"
on storage.objects
for insert
to public
with check (bucket_id = 'product-images');

create policy "Public update access for product images"
on storage.objects
for update
to public
using (bucket_id = 'product-images')
with check (bucket_id = 'product-images');

create policy "Public delete access for product images"
on storage.objects
for delete
to public
using (bucket_id = 'product-images');
