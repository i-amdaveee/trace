import { keccak256, toBytes, type Hex } from "viem";
import { batchRegistryAbi, registryAddress } from "@/lib/chain";
import { adminClient } from "@/lib/server/admin";
import { isHex32, json, readJson } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { relayerAccount, relayerWallet, withRelayerLock } from "@/lib/server/relayer";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Files a "this looks fake" report. One report per device per batch; counts use distinct devices. */
export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!(await rateLimit(`flags:ip:${ip}`, 5, 60 * 60_000))) return json({ error: "slow_down", message: "Too many reports. Try again later." }, 429);
  const body = await readJson(req);
  const { batchId, deviceId, reason, evidence } = (body ?? {}) as Record<string, unknown>;
  if (!isHex32(batchId)) return json({ error: "bad_batch_id", message: "That batch code isn't valid." }, 400);
  if (typeof deviceId !== "string" || !UUID.test(deviceId)) return json({ error: "bad_device" }, 400);
  const text = typeof reason === "string" ? reason.trim() : "";
  if (text.length < 10 || text.length > 500) return json({ error: "bad_reason", message: "Tell us what looks wrong, in 10 to 500 characters." }, 400);
  const extra = typeof evidence === "string" ? evidence.trim().slice(0, 500) : null;
  if (!(await rateLimit(`flags:batch:${(batchId as string).toLowerCase()}:${deviceId}`, 2, 60 * 60_000))) return json({ error: "slow_down" }, 429);

  const db = adminClient();
  if (!db) return json({ error: "not_configured" }, 503);
  const id = (batchId as string).toLowerCase();
  const { data: batch } = await db.from("batch_metadata").select("batch_id").eq("batch_id", id).maybeSingle();
  if (!batch) return json({ error: "batch_not_found", message: "We can't find that batch to report." }, 404);

  const reasonHash = keccak256(toBytes(`${id}:${deviceId.toLowerCase()}:${text}`));
  const { error } = await db.from("batch_flags").insert({ batch_id: id, device_id: deviceId.toLowerCase(), reason_hash: reasonHash, reason: text, evidence: extra });
  if (error) {
    if (error.code === "23505") return json({ ok: true, already: true }); // this device already reported this batch
    return json({ error: "db_error" }, 500);
  }

  // Best effort: also record the report hash on-chain through the relayer.
  const registry = registryAddress();
  const wallet = relayerWallet();
  const account = relayerAccount();
  if (registry && wallet && account) {
    withRelayerLock(() => wallet.writeContract({ address: registry, abi: batchRegistryAbi, functionName: "flagBatch", args: [id as Hex, reasonHash] }))
      .then((tx) => db.from("batch_flags").update({ tx_hash: tx }).eq("reason_hash", reasonHash))
      .catch(() => undefined);
  }
  return json({ ok: true });
}
