-- Trace Supabase schema, part 2: unit leaves (server-only), batch status, transfer de-duplication.
-- Apply in the Supabase SQL Editor after 202401010000_create_batch_metadata.sql.

-- Merkle leaves (hashes of unit codes) so the claim relayer can build proofs.
-- Leaves are hashes of 256-bit random codes: they reveal nothing about the codes, but there is
-- still no reason to publish them, so this table has RLS on and NO public policy.
create table if not exists public.batch_unit_leaves (
  batch_id text primary key references public.batch_metadata(batch_id) on delete cascade,
  leaves text[] not null,
  created_at timestamptz not null default now(),
  constraint batch_unit_leaves_nonempty check (array_length(leaves, 1) between 1 and 200)
);

alter table public.batch_unit_leaves enable row level security;
revoke all on public.batch_unit_leaves from anon, authenticated;

-- Mirrors the on-chain status so the app can show recalls without an RPC call.
alter table public.batch_metadata
  add column if not exists status text not null default 'active'
  check (status in ('active', 'recalled'));

alter table public.batch_metadata
  add column if not exists register_tx text;

-- A transaction can be synced more than once; keep one row per (tx, status).
create unique index if not exists transfers_tx_status_uidx
  on public.transfers(tx_hash, status) where tx_hash is not null;

-- One report per device per batch.
create unique index if not exists batch_flags_batch_device_uidx
  on public.batch_flags(batch_id, device_id);

-- Lookups by holder for "my batches".
create index if not exists batch_metadata_holder_idx on public.batch_metadata(lower(current_holder));
create index if not exists batch_metadata_registrant_idx on public.batch_metadata(lower(registrant));
