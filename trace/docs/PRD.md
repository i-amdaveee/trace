# Trace: product requirements

> Demo on a test network. No real money. Not an official or regulatory system.

## The problem
Fake and diverted products reach buyers because nothing tells a buyer whether *this exact pack* is genuine. Printed seals and QR codes are easy to copy. Buyers can't tell if a pack was already sold, moved by someone who shouldn't have had it, or recalled. Small producers (food, cosmetics, household goods, medicine) have no affordable way to prove their packs are real.

## What Trace does
A producer registers a batch and gets one unique, unguessable QR code per pack. A buyer scans a pack and gets a clear answer in seconds:

| Scan result | Meaning |
| --- | --- |
| **Genuine** | First time this exact code was scanned. It is now marked used. |
| **Already used** | Someone scanned it before. This pack may be a copy. |
| **Invalid code** | The batch is real but this code isn't one of its units. Likely fake. |
| **Recalled / Expired** | The producer pulled it, or it is past its date. |
| **Be careful** | Several different people reported this batch. |
| **Not found** | Not in the record. Treat with caution. |

Because the first scan "uses up" the code, a copied QR fails the second time. That is the core idea.

## Who it is for
- **Producers / brands**: register batches, print QR sheets, hand batches to distributors, recall bad batches.
- **Distributors / sellers**: receive and pass on custody; the chain of hands stays visible.
- **Buyers**: scan, no account, no wallet, no app install.

## Key flows
1. **Register**: sign in (email or phone), enter product details, units (1-200) and optional expiry. The app creates a secret code per unit, records a fingerprint of them on-chain, saves readable details, and shows QR codes to print. Codes are shown once and never stored on our servers.
2. **Hand over**: current holder proposes a transfer to another wallet; the recipient accepts. History is public.
3. **Scan**: buyer scans a unit QR. A relayer claims the unit on-chain on their behalf (no gas or wallet for the buyer).
4. **Report**: anyone can report a batch. One report per device per batch; counts use distinct devices.
5. **Recall**: only the original producer can recall.

## Principles
- A buyer needs nothing: no wallet, no account.
- The chain is the source of truth for registration, custody, claims and recalls; the database holds readable details and reports.
- Secrets stay secret: unit codes never leave the producer's browser; server keys are server-only.
- Calm and clear: one obvious answer per scan.

## Success looks like (demo)
- A producer registers a batch and prints QR codes in under 3 minutes.
- A first scan returns "Genuine" in under 10 seconds; a repeat scan returns "Already used".
- A flagged or recalled batch warns buyers.

## Non-goals (for now)
Real payments, regulatory certification, physical tamper-proof packaging, strong protection against a determined attacker making many fake accounts, and mainnet deployment.

## Known limits
- A copied QR *before* the real pack is first scanned can be the one that claims. Trace tells the *later* scanner it's a possible copy; it can't say which pack is the original.
- Report counts can be gamed with many devices; rate limits blunt but don't solve this.
- Demo uses Base Sepolia only.
