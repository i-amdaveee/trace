-- Trace Supabase schema, part 8: scan history, so producers can see how many units were scanned and when.
-- Apply in the Supabase SQL Editor after 202412150001_identity_lock.sql.

-- One row per unit that has been claimed. Private: it holds the unit leaf and the transaction.
create table if not exists public.unit_claims (
  batch_id text not null references public.batch_metadata(batch_id) on delete cascade,
  unit_leaf text not null,
  claimed_at timestamptz not null,
  tx_hash text,
  primary key (batch_id, unit_leaf)
);

alter table public.unit_claims enable row level security;
revoke all on public.unit_claims from anon, authenticated;
grant all on public.unit_claims to service_role;

-- Public face: only which batch and when. No leaves, no transactions.
create or replace view public.batch_scans as
  select batch_id, claimed_at from public.unit_claims;

grant select on public.batch_scans to anon, authenticated;
