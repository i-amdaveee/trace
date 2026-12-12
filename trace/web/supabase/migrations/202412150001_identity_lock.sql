-- Trace Supabase schema, part 7: lock username and company name for 14 days after they are set.
-- Apply in the Supabase SQL Editor after 202412140001_rate_limits.sql.

alter table public.profiles add column if not exists identity_set_at timestamptz;

-- Existing profiles: the lock runs from when the profile was created.
update public.profiles set identity_set_at = created_at where identity_set_at is null;

-- To let someone change their name early (for example while testing), run:
--   update public.profiles set identity_set_at = now() - interval '15 days' where username = 'their-username';
