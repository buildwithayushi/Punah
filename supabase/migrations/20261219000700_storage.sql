-- =============================================================================
-- SpotDeal - Phase 1 - 0007 storage
-- One public-read bucket for listing photos. Uploads are restricted to the
-- uploader's own folder (<user_id>/...), with a size cap and image-only types.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,                                                        -- public read
  5242880,                                                     -- 5 MB per file
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']  -- images only
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Anyone (even signed-out) may view marketplace photos.
drop policy if exists "listing images are publicly readable" on storage.objects;
create policy "listing images are publicly readable" on storage.objects
  for select
  using (bucket_id = 'listing-images');

-- Signed-in users may upload only into their own <auth.uid()>/ folder.
drop policy if exists "users upload to their own folder" on storage.objects;
create policy "users upload to their own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users update their own images" on storage.objects;
create policy "users update their own images" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "users delete their own images" on storage.objects;
create policy "users delete their own images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
