# Run Trace locally

## 1. Get the code
```bash
git clone https://github.com/i-amdaveee/trace.git
cd trace
git checkout claude/chat-session-lr4cf9   # or feat/batch-registry once merged
```
Already cloned? `git fetch origin && git checkout claude/chat-session-lr4cf9 && git pull`.

## 2. Install and configure
```bash
cd trace/web
npm install
cp .env.example .env.local    # then fill it in (see below)
```
Minimum to see the app: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_PRIVY_APP_ID`.
In the Privy dashboard add `http://localhost:3000` under allowed origins.

## 3. Run
```bash
npm run dev      # http://localhost:3000
```
Other checks: `npm run typecheck`, `npm run lint`, `npm run build`, `node --import tsx --test lib/__tests__/merkle.test.ts`.

## 4. Database (once)
Supabase -> SQL Editor: run, in order, `web/supabase/migrations/202401010000_create_batch_metadata.sql` then `202412100001_unit_leaves_and_sync.sql`.

## 5. Phone camera needs HTTPS
Phones only allow the camera on HTTPS pages. Use a tunnel, or deploy:
```bash
npx cloudflared tunnel --url http://localhost:3000
```
Or deploy on Vercel (root directory `trace/web`, add the env vars). Add the https address to Privy allowed origins.

## 6. Turn on real registration and claims
1. Deploy `contracts/src/BatchRegistry.sol` to Base Sepolia (see `contracts/README.md`), set `NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS`.
2. Set `SUPABASE_SERVICE_ROLE_KEY` (server only).
3. Create a throwaway test wallet, fund it with Base Sepolia ETH, set `RELAYER_PRIVATE_KEY`.
4. Fund the producer's wallet too (their address is shown on the register review step; faucet link included).

Never paste secret keys into chat or commit `.env.local`.
