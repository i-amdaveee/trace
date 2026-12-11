# Status

_Last updated 2026-12-10._

## Done
- Contract `BatchRegistry` (hardened, tested in Foundry) and Supabase schema (+ migration 2).
- Web: landing, scan, register (+ QR sheet, CSV), sign-in, batches, batch detail (custody trail, hand-over, accept, cancel, recall), my batches, report a problem.
- API: `/api/batches` (save details, verified against chain), `/api/claim` (commit-reveal relayer), `/api/flags`, `/api/sync`.
- `web/lib` chain logic verified against the real contract in an in-memory EVM (register, claim, duplicate/fake/early-reveal rejection).
- Lint, typecheck, unit tests, production build all pass.

## Not verified (needs real services)
- Writes to Supabase, relayer claims and flags on-chain (need service-role key, funded relayer, deployed contract).
- Camera scanning on a real phone; Privy login in a real browser.
- Visual pass of register / my batches / batch detail / report screens at all sizes.

## Next
1. Apply migration 2 in Supabase; deploy contract; fill `.env.local`; run end to end on a phone over HTTPS.
2. Seed demo data (a few batches) for the demo.
3. Visual polish pass + empty/error states; photo upload; dark mode (optional).
4. Ponder indexer for transfer/flag history (`indexer/` is empty).
5. PWA support; proper rate limiting (Upstash / Vercel WAF) before any public demo.
6. Rotate any keys that were ever pasted into chat or logs.
