-- Trace Supabase schema, part 9: product photos.
-- Apply in the Supabase SQL Editor after 202412160001_scan_history.sql.

-- A public bucket: anyone can VIEW a photo by its link. Nobody can upload with the public key;
-- uploads go through the server (service role), which checks the login, size and file type.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('batch-photos', 'batch-photos', true, 1000000, array['image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = 1000000, allowed_mime_types = array['image/jpeg', 'image/webp'];
