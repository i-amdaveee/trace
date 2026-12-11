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
  if (!rateLimit(`fund:ip:${clientIp(req)}`, 10, 60 * 60_000)) return json({ error: "slow_down" }, 429);

  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  const secret = process.env.PRIVY_APP_SECRET;
  const relayer = relayerAccount();
  const wallet = relayerWallet();
  if (!appId || !secret || !relayer || !wallet) return json({ status: "not_configured" }, 503);

  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "sign_in_required" }, 401);
  const body = await readJson(req);
  if (!body || typeof body.address !== "string" || !isAddress(body.address)) return json({ error: "bad_address" }, 400);
  const address = getAddress(body.address);

  const privy = new PrivyClient(appId, secret);
  let userId: string;
  try {
    userId = (await privy.verifyAuthToken(token)).userId;
    const user = await privy.getUserById(userId);
    const owns = user.linkedAccounts.some((a) => a.type === "wallet" && getAddress(a.address) === address);
    if (!owns) return json({ error: "not_your_wallet" }, 403);
  } catch {
    return json({ error: "sign_in_required" }, 401);
  }

  const pub = getPublicClient();
  if ((await pub.getBalance({ address })) >= ENOUGH) return json({ status: "enough" });

  if (!rateLimit(`fund:user:${userId}`, 3, 24 * 60 * 60_000) || !rateLimit("fund:global", 40, 60 * 60_000)) {
    return json({ status: "limit_reached" }, 429);
  }
  if ((await pub.getBalance({ address: relayer.address })) < RESERVE + TOP_UP) return json({ status: "unavailable" }, 503);

  try {
    const hash = await withRelayerLock(() => wallet.sendTransaction({ to: address, value: TOP_UP }));
    await pub.waitForTransactionReceipt({ hash, timeout: 45_000 });
    return json({ status: "funded", txHash: hash });
  } catch {
    return json({ status: "failed" }, 502);
  }
}
