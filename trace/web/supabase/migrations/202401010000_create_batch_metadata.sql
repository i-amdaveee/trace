-- Trace Supabase schema: batch metadata, custody transfers, and flags.

create table if not exists public.batch_metadata (
  id bigint generated always as identity primary key,
  batch_id text not null unique,
  metadata_hash text not null,
  units_root text,
  num_units integer not null check (num_units > 0 and num_units <= 200),
  product_name text not null,
  category text not null,
  description text not null default '',
  producer_name text not null,
  registrant text not null,
  current_holder text not null,
  expiry bigint not null default 0 check (expiry >= 0),
  photo text,
  created_at timestamptz not null default now(),
  constraint batch_metadata_batch_id_format check (batch_id ~ '^0x[0-9a-fA-F]{64}$'),
  constraint batch_metadata_metadata_hash_format check (metadata_hash ~ '^0x[0-9a-fA-F]{64}$')
);

create table if not exists public.transfers (
  id bigint generated always as identity primary key,
  batch_id text not null references public.batch_metadata(batch_id) on delete cascade,
  from_address text not null,
  to_address text not null,
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'cancelled')),
  tx_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.batch_flags (
  id bigint generated always as identity primary key,
  batch_id text not null references public.batch_metadata(batch_id) on delete cascade,
  device_id text not null,
  reason_hash text not null unique,
  reason text not null,
  evidence text,
  reporter_address text,
  tx_hash text,
  created_at timestamptz not null default now(),
  constraint batch_flags_reason_hash_format check (reason_hash ~ '^0x[0-9a-fA-F]{64}$')
);

create index if not exists transfers_batch_id_idx on public.transfers(batch_id);
create index if not exists batch_flags_batch_id_idx on public.batch_flags(batch_id);
create index if not exists batch_flags_device_id_idx on public.batch_flags(device_id);

create or replace view public.batch_flag_counts
with (security_invoker = true) as
select batch_id, count(distinct device_id)::integer as flag_count
from public.batch_flags
group by batch_id;

alter table public.batch_metadata enable row level security;
alter table public.transfers enable row level security;
alter table public.batch_flags enable row level security;

drop policy if exists "Batch metadata is readable by everyone" on public.batch_metadata;
create policy "Batch metadata is readable by everyone"
  on public.batch_metadata for select using (true);

drop policy if exists "Transfers are readable by everyone" on public.transfers;
create policy "Transfers are readable by everyone"
  on public.transfers for select using (true);

drop policy if exists "Flags are readable by everyone" on public.batch_flags;
create policy "Flags are readable by everyone"
  on public.batch_flags for select using (true);

revoke insert, update, delete on public.batch_metadata from anon, authenticated;
revoke insert, update, delete on public.transfers from anon, authenticated;
revoke insert, update, delete on public.batch_flags from anon, authenticated;

grant select on public.batch_metadata to anon, authenticated;
grant select on public.transfers to anon, authenticated;
grant select on public.batch_flags to anon, authenticated;
grant select on public.batch_flag_counts to anon, authenticated;

comment on table public.batch_metadata is 'Off-chain batch metadata keyed by the on-chain batch id.';
comment on table public.transfers is 'Custody transfer history keyed by on-chain batch id.';
comment on table public.batch_flags is 'Flag reports; counts are distinct device_id per batch.';
