/** Turns wallet/chain errors into something a person can act on. */
export function friendlyTxError(e: unknown, fallback = "Something went wrong. Nothing was changed; please try again."): string {
  const t = String((e as { shortMessage?: string; message?: string })?.shortMessage ?? (e as Error)?.message ?? e);
  if (/rejected|denied|cancel/i.test(t)) return "You cancelled the request, so nothing changed.";
  if (/insufficient funds|exceeds the balance|gas/i.test(t)) return "Your wallet has no test ETH to pay the small network fee. Get some from the faucet, then try again.";
  if (/NotCurrentHolder/.test(t)) return "Only the current holder can do that.";
  if (/NotProposedRecipient/.test(t)) return "This hand-over wasn't addressed to your wallet.";
  if (/BatchExpired/.test(t)) return "This batch has expired, so it can't change hands.";
  if (/BatchNotActive/.test(t)) return "This batch is no longer active.";
  if (/NotRegistrant/.test(t)) return "Only the producer who registered this batch can do that.";
  return fallback;
}
