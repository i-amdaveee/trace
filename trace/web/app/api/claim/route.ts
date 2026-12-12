import { decodeErrorResult, type Hex } from "viem";
import { BatchStatus, batchRegistryAbi, computeCommitment, getPublicClient, registryAddress } from "@/lib/chain";
import { leafOf, proofAt, verifyProof } from "@/lib/merkle";
import { adminClient } from "@/lib/server/admin";
import { isHex32, json, readJson } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { relayerAccount, relayerWallet, withRelayerLock } from "@/lib/server/relayer";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Claims one unit for the buyer. The contract needs commit, wait one block, reveal; the relayer does
 * all three so the buyer needs no wallet and no gas.
 *
 * status: claimed | already_claimed | invalid_code | batch_not_found | recalled | expired | not_configured | busy
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!(await rateLimit(`claim:ip:${ip}`, 12, 60_000))) return json({ status: "busy", message: "Too many tries. Wait a minute." }, 429);
  const body = await readJson(req);
  const batchId = body?.batchId;
  const unitCode = body?.unitCode;
  if (!isHex32(batchId) || !isHex32(unitCode)) return json({ status: "invalid_code" }, 400);
  if (!(await rateLimit(`claim:batch:${(batchId as string).toLowerCase()}`, 60, 60_000))) return json({ status: "busy", message: "This batch is busy. Try again shortly." }, 429);

  const registry = registryAddress();
  const db = adminClient();
  const account = relayerAccount();
  const wallet = relayerWallet();
  if (!registry || !db || !account || !wallet) return json({ status: "not_configured" }, 503);

  const id = (batchId as string).toLowerCase() as Hex;
  const code = (unitCode as string).toLowerCase() as Hex;
  const client = getPublicClient();

  const { data: row } = await db.from("batch_unit_leaves").select("leaves").eq("batch_id", id).maybeSingle();
  if (!row) return json({ status: "batch_not_found" }, 404);
  const leaves = row.leaves as Hex[];
  const leaf = leafOf(code);
  const index = leaves.indexOf(leaf);
  if (index === -1) return json({ status: "invalid_code" }); // not one of this batch's units: a fake or a typo

  const batch = await client.readContract({ address: registry, abi: batchRegistryAbi, functionName: "getBatch", args: [id] });
  if (batch.status === BatchStatus.None) return json({ status: "batch_not_found" }, 404);
  if (batch.status === BatchStatus.Recalled) return json({ status: "recalled" });
  if (batch.expiry !== 0n && BigInt(Math.floor(Date.now() / 1000)) >= batch.expiry) return json({ status: "expired" });

  /** Keeps a private record of each claimed unit (leaf + time) so producers can see scan activity. */
  const record = (claimedAtSec: number, tx?: string) => {
    if (!claimedAtSec) return;
    void db
      .from("unit_claims")
      .upsert({ batch_id: id, unit_leaf: leaf, claimed_at: new Date(claimedAtSec * 1000).toISOString(), tx_hash: tx ?? null }, { onConflict: "batch_id,unit_leaf", ignoreDuplicates: true })
      .then(() => undefined, () => undefined);
  };

  const claimedInfo = async () => {
    const c = await client.readContract({ address: registry, abi: batchRegistryAbi, functionName: "getUnitClaim", args: [id, leaf] });
    return { claimedAt: Number(c.claimedAt) };
  };
  if (await client.readContract({ address: registry, abi: batchRegistryAbi, functionName: "isUnitClaimed", args: [id, leaf] })) {
    const info = await claimedInfo();
    record(info.claimedAt); // fills in claims made before scan history existed
    return json({ status: "already_claimed", ...info });
  }

  const proof = proofAt(leaves, index);
  if (!verifyProof(proof, batch.unitsRoot, leaf)) return json({ status: "invalid_code" }); // leaves disagree with the chain

  try {
    const txHash = await withRelayerLock(async () => {
      const commitment = computeCommitment(id, code, account.address);
      const existing = await client.readContract({ address: registry, abi: batchRegistryAbi, functionName: "getCommitment", args: [account.address, commitment] });
      let commitBlock = existing;
      if (existing === 0n) {
        const hash = await wallet.writeContract({ address: registry, abi: batchRegistryAbi, functionName: "commitClaim", args: [commitment] });
        commitBlock = (await client.waitForTransactionReceipt({ hash })).blockNumber;
      }
      // the contract only lets us reveal in a LATER block than the commit
      for (let i = 0; i < 40 && (await client.getBlockNumber()) <= commitBlock; i++) await new Promise((r) => setTimeout(r, 500));
      const { request } = await client.simulateContract({ address: registry, abi: batchRegistryAbi, functionName: "revealClaim", args: [id, code, proof], account });
      const hash = await wallet.writeContract(request);
      const receipt = await client.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error("reveal reverted");
      return hash;
    });
    const claimedAt = Math.floor(Date.now() / 1000);
    record(claimedAt, txHash);
    return json({ status: "claimed", txHash, claimedAt });
  } catch (err) {
    const text = String((err as { shortMessage?: string; message?: string })?.shortMessage ?? (err as Error)?.message ?? err);
    // someone else claimed it a moment before us
    if (/UnitAlreadyClaimed/.test(text)) return json({ status: "already_claimed" });
    if (/insufficient funds/i.test(text)) return json({ status: "busy", message: "The claim service needs topping up. Try again later." }, 503);
    void decodeErrorResult; // (kept for debugging revert data when needed)
    console.error("claim failed", text.slice(0, 300));
    return json({ status: "busy", message: "We couldn't finish the claim. Please try again." }, 502);
  }
}
