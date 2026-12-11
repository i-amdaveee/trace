import "server-only";
import { PrivyClient } from "@privy-io/server-auth";
import { getAddress, type Address } from "viem";

/** Verifies the Privy access token on a request and returns who it is and which wallets they own. */
export async function authUser(req: Request): Promise<{ userId: string; wallets: Address[] } | "not_configured" | null> {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  const secret = process.env.PRIVY_APP_SECRET;
  if (!appId || !secret) return "not_configured";
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  try {
    const privy = new PrivyClient(appId, secret);
    const { userId } = await privy.verifyAuthToken(token);
    const user = await privy.getUserById(userId);
    const wallets = user.linkedAccounts.flatMap((a) => (a.type === "wallet" ? [getAddress(a.address)] : []));
    return { userId, wallets };
  } catch {
    return null;
  }
}
