/**
 * Seeds Trace with a handful of REAL demo batches on Base Sepolia (and their details in Supabase).
 *
 * Run from trace/web:   npm run seed          (add  -- --force  to seed again)
 *
 * Reads trace/web/.env.local. Needs:
 *   NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 *   SEED_PRIVATE_KEY   a throwaway TEST wallet with a little Base Sepolia ETH (falls back to RELAYER_PRIVATE_KEY)
 * Optional:
 *   SEED_OWNER_ADDRESS your own wallet: one batch is handed to it so you can try "accept" in My batches
 *   SEED_SITE_URL      base address used in the QR links (default http://localhost:3000)
 *
 * Writes the QR links to seed-output/links.csv (git-ignored). Treat that file as secret: each link is one unit.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { createPublicClient, createWalletClient, getAddress, http, isAddress, keccak256, toBytes, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { batchRegistryAbi } from "../lib/batch-registry-abi";
import { computeBatchId, computeCommitment } from "../lib/chain";
import { proofAt } from "../lib/merkle";
import { hashMetadata, type BatchMetadata } from "../lib/metadata";
import { buildBatchTree, generateSalt, generateUnitCodes, unitLink } from "../lib/units";

function need(name: string): string {
  const v = process.env[name];
  if (!v) { console.error(`Missing ${name} in .env.local`); process.exit(1); }
  return v;
}

const registry = getAddress(need("NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS"));
const rawKey = process.env.SEED_PRIVATE_KEY || process.env.RELAYER_PRIVATE_KEY;
if (!rawKey) { console.error("Set SEED_PRIVATE_KEY (a funded test wallet) in .env.local"); process.exit(1); }
const account = privateKeyToAccount((rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`) as Hex);
const site = (process.env.SEED_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const owner = process.env.SEED_OWNER_ADDRESS && isAddress(process.env.SEED_OWNER_ADDRESS) ? getAddress(process.env.SEED_OWNER_ADDRESS) : null;
const force = process.argv.includes("--force");

const transport = http(process.env.NEXT_PUBLIC_RPC_URL || undefined);
const pub = createPublicClient({ chain: baseSepolia, transport });
const wallet = createWalletClient({ account, chain: baseSepolia, transport });
const db = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

type Plan = { meta: BatchMetadata; units: number; days: number; story: "plain" | "claimed" | "reported" | "recalled" | "handover" };
const YEAR = 365;
const plans: Plan[] = [
  { meta: { productName: "Single-origin coffee 250g", category: "Food & drink", description: "Washed arabica from a single highland farm, roasted in small lots.", producerName: "Kilima Roasters (demo)", photo: null }, units: 24, days: YEAR, story: "claimed" },
  { meta: { productName: "Cold-pressed olive oil 500ml", category: "Food & drink", description: "Early-harvest extra virgin oil, bottled within a week of pressing.", producerName: "Terra Verde Co-op (demo)", photo: null }, units: 12, days: YEAR, story: "plain" },
  { meta: { productName: "Vitamin C serum 30ml", category: "Beauty & care", description: "Brightening face serum. Reported by shoppers after some bottles arrived with broken seals.", producerName: "Lumen Skin Lab (demo)", photo: null }, units: 10, days: YEAR, story: "reported" },
  { meta: { productName: "Trail runner sneakers", category: "Fashion", description: "Recalled after a sole-bonding defect was found in this batch.", producerName: "Stride Works (demo)", photo: null }, units: 8, days: YEAR, story: "recalled" },
  { meta: { productName: "Wildflower honey 340g", category: "Food & drink", description: "Raw, unfiltered honey from hive collectives. Currently in transit to a retailer.", producerName: "Bee Collective (demo)", photo: null }, units: 10, days: YEAR, story: "handover" },
];

async function send(fn: Parameters<typeof wallet.writeContract>[0]["functionName"], args: readonly unknown[]): Promise<Hex> {
  const hash = await wallet.writeContract({ address: registry, abi: batchRegistryAbi, functionName: fn, args } as never);
  const r = await pub.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`${String(fn)} reverted (${hash})`);
  return hash;
}

async function waitNextBlock(from: bigint) {
  while ((await pub.getBlockNumber()) <= from) await new Promise((r) => setTimeout(r, 1500));
}

async function main() {
  const bal = await pub.getBalance({ address: account.address });
  console.log(`Seeding from ${account.address} (balance ${Number(bal) / 1e18} ETH) into ${registry}`);
  if (bal === 0n) { console.error("That wallet has no Base Sepolia ETH. Fund it from a faucet first."); process.exit(1); }

  if (!force) {
    const { data } = await db.from("batch_metadata").select("batch_id").ilike("registrant", account.address).like("producer_name", "%(demo)").limit(1);
    if (data?.length) { console.log("Demo batches from this wallet already exist. Use  npm run seed -- --force  to add more."); return; }
  }

  const rows: string[] = ["product,unit,link"];
  for (const p of plans) {
    console.log(`\n• ${p.meta.productName}`);
    const salt = generateSalt();
    const batchId = computeBatchId(account.address, salt);
    const codes = generateUnitCodes(p.units);
    const { leaves, root } = buildBatchTree(codes);
    const expiry = BigInt(Math.floor(Date.now() / 1000) + p.days * 86400);

    const regTx = await send("registerBatch", [salt, hashMetadata(p.meta), root, expiry]);
    console.log(`  registered ${batchId.slice(0, 10)}…`);

    const id = batchId.toLowerCase();
    const { error } = await db.from("batch_metadata").insert({
      batch_id: id, metadata_hash: hashMetadata(p.meta), units_root: root, num_units: p.units,
      product_name: p.meta.productName, category: p.meta.category, description: p.meta.description, producer_name: p.meta.producerName,
      registrant: account.address, current_holder: account.address, expiry: Number(expiry), photo: null, register_tx: regTx,
    });
    if (error) throw new Error(`Supabase: ${error.message} (is the second migration applied?)`);
    const l = await db.from("batch_unit_leaves").insert({ batch_id: id, leaves: leaves.map((x) => x.toLowerCase()) });
    if (l.error) throw new Error(`Supabase: ${l.error.message}`);

    codes.forEach((c, i) => rows.push(`"${p.meta.productName}",${i + 1},${unitLink(site, batchId, c)}`));

    if (p.story === "claimed") {
      // Claim unit 1 so scanning its link shows "already used".
      const code = codes[0];
      const commitment = computeCommitment(batchId, code, account.address);
      await send("commitClaim", [commitment]);
      const at = await pub.getBlockNumber();
      await waitNextBlock(at);
      await send("revealClaim", [batchId, code, proofAt(leaves, 0)]);
      console.log("  claimed unit 1 (its link now shows as already used)");
    }
    if (p.story === "reported") {
      for (const reason of ["Bottle arrived with the safety seal already broken.", "Batch code printed on the box does not match the bottle."]) {
        const deviceId = crypto.randomUUID();
        const reasonHash = keccak256(toBytes(`${id}:${deviceId}:${reason}`));
        const tx = await send("flagBatch", [batchId, reasonHash]);
        await db.from("batch_flags").insert({ batch_id: id, device_id: deviceId, reason_hash: reasonHash, reason, tx_hash: tx });
      }
      console.log("  filed 2 reports");
    }
    if (p.story === "recalled") {
      await send("recallBatch", [batchId, keccak256(toBytes(`${id}:recall`))]);
      await db.from("batch_metadata").update({ status: "recalled" }).eq("batch_id", id);
      console.log("  recalled");
    }
    if (p.story === "handover") {
      const to: Address = owner ?? getAddress("0x000000000000000000000000000000000000dEaD");
      const tx = await send("proposeTransfer", [batchId, to]);
      await db.from("transfers").insert({ batch_id: id, from_address: account.address, to_address: to, status: "proposed", tx_hash: tx });
      console.log(owner ? "  proposed a handover to your wallet (accept it in My batches)" : "  proposed a handover to a placeholder (set SEED_OWNER_ADDRESS to hand one to yourself)");
    }
  }

  mkdirSync("seed-output", { recursive: true });
  writeFileSync("seed-output/links.csv", rows.join("\n") + "\n");
  console.log(`\nDone. QR links saved to seed-output/links.csv (keep it private).`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
