import "server-only";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN } from "@/lib/chain";
import { normalizePrivateKey } from "@/lib/key";

export function relayerAccount() {
  const pk = normalizePrivateKey(process.env.RELAYER_PRIVATE_KEY);
  return pk ? privateKeyToAccount(pk) : null;
}

export function relayerWallet() {
  const account = relayerAccount();
  if (!account) return null;
  return createWalletClient({ account, chain: CHAIN, transport: http(process.env.NEXT_PUBLIC_RPC_URL || undefined) });
}

/** The relayer signs one transaction at a time so nonces never collide under concurrent requests. */
let queue: Promise<unknown> = Promise.resolve();
export function withRelayerLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}
