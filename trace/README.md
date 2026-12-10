# Supply Trace

Supply Trace is a demo product-authenticity app for the Base Sepolia testnet. It lets a producer register a batch, print one QR code per unit, pass custody to another seller, and lets a buyer scan a unit to check whether it is genuine, already claimed, expired, recalled, or reported.

> **Demo only.** This runs on a test network with no real money. It is not an official, regulatory, or certification system.

## The problem

Counterfeit and diverted goods are hard to verify after they leave the producer. Paper seals can be copied, and buyers usually have no way to tell whether a product has already been claimed, transferred, recalled, or reported.

Supply Trace explores a simple model:

- the producer registers a batch on-chain;
- every unit gets a unique, high-entropy code and QR;
- custody changes are recorded as transfers;
- the first valid scan claims a unit;
- a second scan is treated as a possible clone;
- anyone can flag a batch or report a problem.

## How it works

1. **Register.** A producer signs in with a Privy embedded wallet and registers a batch. The contract derives the batch id from `keccak256(producer, salt)` and stores the metadata hash, the Merkle root of the unit leaves, and an optional expiry.
2. **Distribute.** The app stores human-readable metadata in Supabase and generates one QR code per unit. Unit codes are shown once and are not stored on the server.
3. **Hand over.** The current holder proposes a custody transfer; the recipient accepts it. Transfers and recall events are part of the public record.
4. **Scan.** A buyer scans a unit QR. A relayer commits to the claim, waits one block, then reveals the unit code and Merkle proof. The contract marks the unit claimed. A second claim of the same unit fails.

## What lives where

| Data | Location | Why |
| --- | --- | --- |
| Batch id, metadata hash, unit Merkle root, expiry, custody, claims, flags, recalls | `BatchRegistry` on Base Sepolia | Public, tamper-evident record |
| Product name, description, producer name, photo, display metadata | Supabase Postgres | Human-readable data that does not belong on-chain |
| Custody history and flag reports | Supabase tables, keyed by batch id | Queryable history for the app and future indexer |
| Unit codes and QR contents | Held by the producer / buyer | The code is the secret; only its hash goes on-chain |

The chain is the source of truth for registration, custody, expiry, claims, and recalls. Supabase is the display and reporting layer.

## Architecture

```text
Next.js app (Privy + wagmi/viem)
  |
  |-- reads/writes ----------> BatchRegistry (Base Sepolia)
  |
  |-- reads metadata --------> Supabase (Postgres + RLS)
  |
  |-- server relayer API ----> BatchRegistry
  |
  `-- future Ponder indexer -> BatchRegistry events -> Supabase/read models
```

## Repository layout

```text
trace/
  contracts/                 Solidity + Foundry
    src/BatchRegistry.sol
    test/                    unit, fuzz, invariant, and security-finding tests
    script/                  deployment script
  web/                       Next.js App Router app
    app/                     register, batches, scan, report, auth screens
    pages/api/               relayer claim route
    lib/                     Supabase, Privy, wagmi, env, strings
    supabase/migrations/     database schema and RLS policies
  indexer/                   Ponder indexer (not started)
  docs/STATUS.md             working handoff notes and stage status
```

## Contract surface

`BatchRegistry` stores only hashes and ids.

**Registration**

- `registerBatch(salt, metadataHash, unitsRoot, expiry)`
- `computeBatchId(registrant, salt)`

The stored batch id is derived from the caller and salt, so an attacker cannot squat another producer's chosen id.

**Custody**

- `proposeTransfer(batchId, to)`
- `acceptTransfer(batchId)`
- `cancelTransfer(batchId)`

**Claims**

- `commitClaim(commitment)`
- `revealClaim(batchId, unitCode, proof)`

Commitments are scoped per sender. The reveal must happen in a later block, the Merkle proof must match the batch root, and a unit can only be claimed once.

**Flags and recall**

- `flagBatch(batchId, reasonHash)`
- `recallBatch(batchId, reasonHash)`

Anyone can flag. Only the original registrant can recall. Flag counts are de-duplicated off-chain.

**Expiry**

- `expiry == 0` means no expiry.
- Expired means `block.timestamp >= expiry`.
- Expired batches block claims, transfer proposals, and transfer acceptance.
- Flagging, recall, and transfer cancellation still work after expiry.

## Security model

- **Sender-scoped commitments:** one sender cannot consume or block another sender's commitment.
- **Derived batch ids:** ids include the registrant address, preventing id squatting.
- **High-entropy unit codes:** codes must be 32 random bytes from a cryptographically secure browser source. Low-entropy codes can be brute-forced from the public commitment.
- **Commit-reveal:** a claim is committed first and revealed at least one block later.
- **Single claim:** the Merkle leaf is marked claimed before the event is emitted.
- **Expiry enforcement:** claims and custody changes are blocked after expiry.
- **Off-chain report safety:** flag counts come from unique device ids and must be rate-limited by device, IP, and batch. Fresh addresses bypass per-address limits; the contract cannot provide Sybil resistance.
- **Secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `PRIVY_APP_SECRET`, and `RELAYER_PRIVATE_KEY` are server-only. Never expose them in `NEXT_PUBLIC_*` variables, the browser bundle, logs, or the repository.

## Supabase schema

The migration creates:

- `batch_metadata` — one row per batch: product details, metadata hash, unit root, registrant, current holder, expiry.
- `transfers` — many rows per batch: custody history.
- `batch_flags` — many rows per batch: one row per report, with a unique `reason_hash` and a `device_id` used for de-duplicated counts.
- `batch_flag_counts` — a view exposing `batch_id -> flag_count` using `count(distinct device_id)`.

RLS is enabled. Public reads are allowed; writes are intended to go through server-side routes using the service-role key. Apply the migration in the Supabase SQL Editor:

```text
web/supabase/migrations/202401010000_create_batch_metadata.sql
```

## Getting started

### Contracts

Prerequisites: [Foundry](https://book.getfoundry.sh/).

```bash
cd contracts
forge build
forge test
```

Current suite: **48 passing tests** — unit, fuzz, invariant, and security-finding coverage.

### Web app

Prerequisites: Node.js and npm.

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

Then fill in the values in `web/.env.local`. Never paste secret values into chat or commit them.

### Environment variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Public anon key for reads |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Admin writes in route handlers |
| `NEXT_PUBLIC_PRIVY_APP_ID` | browser + server | Privy app id |
| `PRIVY_APP_SECRET` | server only | Privy server client |
| `NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS` | browser + server | Deployed `BatchRegistry` address |
| `RELAYER_PRIVATE_KEY` | server only | Funded key used by the claim relayer |

### Deploy the contract

```bash
cd contracts
forge script script/DeployBatchRegistry.s.sol:DeployBatchRegistry \
  --rpc-url "$BASE_SEPOLIA_RPC_URL" \
  --private-key "$PRIVATE_KEY" \
  --broadcast
```

Set the deployed address as `NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS`.

## Current status

- Smart contract: implemented, hardened, and covered by unit, fuzz, invariant, and security-finding tests.
- Supabase: schema migration created and applied to the hosted project; the three tables and flag-count view are reachable.
- Web: App Router UI scaffold exists, but registration, transfer, scan/claim, report writes, and on-chain reads still need end-to-end wiring.
- Relayer: `web/pages/api/claim.js` is still a placeholder and must be completed before real claims work.
- Indexer: `indexer/` is empty; a Ponder indexer is planned.
- Deployment: the contract has not been deployed to Base Sepolia yet.

## Roadmap

1. Wire registration: generate salt and unit codes, build the Merkle tree, call `registerBatch`, parse the derived batch id, and write metadata to Supabase.
2. Add server-side write routes for batch metadata and flag reports.
3. Wire batch detail and my-batches pages to chain data, the new Supabase columns, `transfers`, and `batch_flag_counts`.
4. Complete the scan/claim relayer with proper ABI encoding, Merkle proofs, rate limits, and status handling.
5. Add the Ponder indexer for transfer and flag history.
6. Deploy to Base Sepolia and run an end-to-end demo.
7. Add PWA support, empty/error states, and demo seed data.

## Limitations

- Demo-only, testnet-only, no real money.
- Not an official or regulatory verification system.
- Per-address limits do not stop Sybil attacks; flag weighting needs off-chain identity or reputation.
- The relayer is trusted to submit claims and must be rate-limited and monitored.
- Unit codes are bearer secrets. Anyone who obtains a valid unused code can claim it first.
