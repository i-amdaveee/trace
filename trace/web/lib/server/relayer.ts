import "server-only";
import { createWalletClient, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN } from "@/lib/chain";

export function relayerAccount() {
  const pk = process.env.RELAYER_PRIVATE_KEY;
  if (!pk || !/^0x[0-9a-fA-F]{64}$/.test(pk)) return null;
  return privateKeyToAccount(pk as Hex);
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
