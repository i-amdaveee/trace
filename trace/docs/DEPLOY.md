# Deploying Trace to Vercel

The site is a Next.js app in `trace/web`. The contract is already on Base Sepolia; this only hosts the website.

## 1. Import the project
1. Vercel → **Add New → Project** → pick the `trace` GitHub repo.
2. **Root Directory:** `trace/web`. Framework: Next.js (auto-detected).
3. **Production branch:** the branch you want live (for example `feat/batch-registry`, or `main` once you merge there).

## 2. Environment variables
Add these under **Settings → Environment Variables** (copy values from your own `.env.local`; never commit them):

| Name | Public? | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | the publishable key |
| `NEXT_PUBLIC_PRIVY_APP_ID` | yes | |
| `NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS` | yes | `0x34E8175E68eF1cB479e23B9c1725BfF206D4E592` |
| `NEXT_PUBLIC_RPC_URL` | yes | optional |
| `SUPABASE_SERVICE_ROLE_KEY` | **secret** | server only |
| `RELAYER_PRIVATE_KEY` | **secret** | throwaway test wallet, funded |
| `PRIVY_APP_SECRET` | **secret** | |

Do not set the `SEED_*` variables on Vercel; seeding runs from your own computer.

## 3. Privy
In the Privy dashboard → your app → **Allowed origins**, add the Vercel address (for example `https://trace-xyz.vercel.app`) and any custom domain.

## 4. Deploy and check
1. Click **Deploy**. The first build takes a couple of minutes.
2. Open the Vercel address on your phone: `/scan` should ask for camera permission (it works because Vercel serves HTTPS).
3. Open a link from `seed-output/links.csv`, replacing `http://localhost:3000` with the Vercel address.
4. Sign in, complete your profile, register a batch.

## 5. Things to know
- Rate limits are shared through Supabase (`rate_hit`, from `202412140001_rate_limits.sql`), so they survive redeploys. If that migration is missing the app falls back to a per-server counter. Still consider Vercel's WAF for bulk abuse.
- `/api/claim` can take up to a minute (it waits a block). The route sets `maxDuration = 60`; make sure your Vercel plan allows that.
- Keep the relayer wallet topped up: it pays gas for every buyer's scan and for new producers' first top-up.
- Rotate any key that was ever pasted into a chat or screenshot.
