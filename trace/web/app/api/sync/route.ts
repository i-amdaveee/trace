import { getAddress, parseEventLogs, type Hex } from "viem";
import { batchRegistryAbi, getPublicClient, registryAddress } from "@/lib/chain";
import { adminClient } from "@/lib/server/admin";
import { isHex32, json, readJson } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * After a custody transfer or a recall is sent from the browser, the app calls this with the
 * transaction hash. We read the receipt from the chain (never trusting the browser) and mirror the
 * result into Supabase so the history and "my batches" stay current. Safe to call repeatedly.
 */
export async function POST(req: Request) {
  if (!(await rateLimit(`sync:${clientIp(req)}`, 30, 60_000))) return json({ error: "slow_down" }, 429);
  const body = await readJson(req);
  const txHash = body?.txHash;
  if (!isHex32(txHash)) return json({ error: "bad_tx" }, 400);
  const registry = registryAddress();
  const db = adminClient();
  if (!registry || !db) return json({ error: "not_configured" }, 503);

  const receipt = await getPublicClient().getTransactionReceipt({ hash: txHash as Hex }).catch(() => null);
  if (!receipt || receipt.status !== "success") return json({ error: "tx_not_found" }, 404);
  const logs = parseEventLogs({ abi: batchRegistryAbi, logs: receipt.logs.filter((l) => l.address.toLowerCase() === registry.toLowerCase()) });

  for (const log of logs) {
    const batchId = (log.args as { batchId?: string }).batchId?.toLowerCase();
    if (!batchId) continue;
    if (log.eventName === "TransferProposed" || log.eventName === "TransferAccepted" || log.eventName === "TransferCancelled") {
      const a = log.args as { from: Hex; to: Hex };
      const status = log.eventName === "TransferProposed" ? "proposed" : log.eventName === "TransferAccepted" ? "accepted" : "cancelled";
      await db.from("transfers").upsert(
        { batch_id: batchId, from_address: getAddress(a.from), to_address: getAddress(a.to), status, tx_hash: txHash },
        { onConflict: "tx_hash,status", ignoreDuplicates: true },
      );
      if (status === "accepted") await db.from("batch_metadata").update({ current_holder: getAddress(a.to) }).eq("batch_id", batchId);
    } else if (log.eventName === "BatchRecalled") {
      await db.from("batch_metadata").update({ status: "recalled" }).eq("batch_id", batchId);
    }
  }
  return json({ ok: true });
}
