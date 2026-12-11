-- Trace Supabase schema, part 5: stricter producer verification.
-- Apply in the Supabase SQL Editor after 202412120001_producer_verification.sql.

-- The domain that was verified, so one domain can only ever belong to one account.
alter table public.profiles add column if not exists verified_host text;
create unique index if not exists profiles_verified_host_uidx on public.profiles (verified_host) where verified_host is not null;

-- A manual "approved by Trace" flag. Only you can set it, in the Supabase dashboard:
--   update public.profiles set approved_at = now() where username = 'some-producer';
alter table public.profiles add column if not exists approved_at timestamptz;

create or replace view public.public_profiles as
  select username, wallet, company, website, contact,
         (website_verified_at is not null) as website_verified,
         (approved_at is not null) as trace_approved
  from public.profiles;

grant select on public.public_profiles to anon, authenticated;
