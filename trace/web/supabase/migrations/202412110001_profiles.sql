-- Trace Supabase schema, part 3: producer profiles.
-- Apply in the Supabase SQL Editor after 202412100001_unit_leaves_and_sync.sql.

-- Private table: holds the account email, so no public access at all. Only the server (service role) touches it.
create table if not exists public.profiles (
  user_id text primary key,              -- Privy user id
  wallet text not null unique,           -- lowercase 0x address of the user's wallet
  username text not null,
  email text not null,                   -- private, never exposed through the public view
  company text,
  website text,
  contact text,                          -- optional public contact (email, phone or link)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$'),
  constraint profiles_wallet_format check (wallet ~ '^0x[0-9a-f]{40}$')
);

create unique index if not exists profiles_username_uidx on public.profiles (lower(username));

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant all on public.profiles to service_role;

-- Public face of a profile: everything except the email and the Privy user id.
create or replace view public.public_profiles as
  select username, wallet, company, website, contact from public.profiles;

grant select on public.public_profiles to anon, authenticated;
