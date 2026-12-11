-- Trace Supabase schema, part 4: website verification for producers.
-- Apply in the Supabase SQL Editor after 202412110001_profiles.sql.

alter table public.profiles add column if not exists website_verified_at timestamptz;

-- Same public view as before, plus a yes/no "website verified" flag (new columns go last).
create or replace view public.public_profiles as
  select username, wallet, company, website, contact,
         (website_verified_at is not null) as website_verified
  from public.profiles;

grant select on public.public_profiles to anon, authenticated;
