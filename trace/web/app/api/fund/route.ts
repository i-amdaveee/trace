import { PrivyClient } from "@privy-io/server-auth";
import { getAddress, isAddress, parseEther } from "viem";
import { getPublicClient } from "@/lib/chain";
import { json, readJson } from "@/lib/server/http";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { relayerAccount, relayerWallet, withRelayerLock } from "@/lib/server/relayer";

export const runtime = "nodejs";
export const maxDuration = 60;

const TOP_UP = parseEther("0.003"); // pays for a handful of registrations on Base Sepolia
const ENOUGH = parseEther("0.001"); // above this the wallet needs nothing
const RESERVE = parseEther("0.01"); // never drain the relayer below this (it pays for buyers' claims)

/**
 * Gives a signed-in producer's new wallet a little test ETH so they never meet a faucet.
 * Testnet convenience only: before real money is involved, replace this with gas sponsorship.
 * Guards: a valid Privy login, the address must belong to that login, tiny amounts,
 * skipped when the wallet already has funds, per-user / per-IP / global caps, and a reserve
 * the relayer keeps for buyers' claims.
 */
export async function POST(req: Request) {
  if (!(await rateLimit(`fund:ip:${clientIp(req)}`, 10, 60 * 60_000))) return json({ error: "slow_down" }, 429);

  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  const secret = process.env.PRIVY_APP_SECRET;
  const relayer = relayerAccount();
  const wallet = relayerWallet();
  if (!appId || !secret || !relayer || !wallet) {
    const missing = [!appId && "NEXT_PUBLIC_PRIVY_APP_ID", !secret && "PRIVY_APP_SECRET", !relayer && "RELAYER_PRIVATE_KEY (needs a 0x prefix and 64 hex characters)"].filter(Boolean).join(", ");
    console.error(`[fund] not configured: missing/invalid ${missing}`);
    return json({ status: "not_configured", detail: missing }, 503);
  }

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "sign_in_required" }, 401);
  const body = await readJson(req);
  if (!body || typeof body.address !== "string" || !isAddress(body.address)) return json({ error: "bad_address" }, 400);
  const address = getAddress(body.address);

  const privy = new PrivyClient(appId, secret);
  let userId: string;
  try {
    userId = (await privy.verifyAuthToken(token)).userId;
  } catch (e) {
    console.error("[fund] token check failed:", e instanceof Error ? e.message : e);
    return json({ error: "token_rejected", detail: "Privy rejected the login token. Check PRIVY_APP_SECRET matches this Privy app." }, 401);
  }
  try {
    const user = await privy.getUserById(userId);
    const owns = user.linkedAccounts.some((a) => a.type === "wallet" && getAddress(a.address) === address);
    if (!owns) {
      console.error(`[fund] wallet ${address} not among user's linked wallets`);
      return json({ error: "not_your_wallet", detail: "That wallet isn't linked to your login." }, 403);
    }
  } catch (e) {
    console.error("[fund] user lookup failed:", e instanceof Error ? e.message : e);
    return json({ error: "user_lookup_failed", detail: "Couldn't read your Privy account." }, 502);
  }

  const pub = getPublicClient();
  if ((await pub.getBalance({ address })) >= ENOUGH) return json({ status: "enough" });

  if (!(await rateLimit(`fund:user:${userId}`, 3, 24 * 60 * 60_000)) || !(await rateLimit("fund:global", 40, 60 * 60_000))) {
    return json({ status: "limit_reached" }, 429);
  }
  if ((await pub.getBalance({ address: relayer.address })) < RESERVE + TOP_UP) {
    console.error("[fund] relayer balance below reserve");
    return json({ status: "unavailable", detail: "The funding wallet is low on test ETH." }, 503);
  }

  try {
    const hash = await withRelayerLock(() => wallet.sendTransaction({ to: address, value: TOP_UP }));
    await pub.waitForTransactionReceipt({ hash, timeout: 45_000 });
    return json({ status: "funded", txHash: hash });
  } catch (e) {
    console.error("[fund] sending failed:", e instanceof Error ? e.message : e);
    return json({ status: "failed", detail: "The top-up transaction failed." }, 502);
  }
}
