"use client";

import { useState } from "react";
import { isAddress, keccak256, toBytes, type Hex } from "viem";
import { usePublicClient, useWriteContract } from "wagmi";
import { Ban, HandCoins, Loader2, UserCheck, X } from "lucide-react";
import { Button } from "@/components/ui";
import { batchRegistryAbi, registryAddress } from "@/lib/chain";
import { derivedStatus, type BatchRow, type TransferRow } from "@/lib/batches";
import { shortAddr } from "@/lib/format";
import { friendlyTxError } from "@/lib/tx-error";
import { useAuth } from "@/lib/use-auth";

/** Hand over, accept, cancel and recall. Shows only what the signed-in wallet is allowed to do. */
export function BatchActions({ batch, transfers, onChanged }: { batch: BatchRow; transfers: TransferRow[]; onChanged: () => void }) {
  const { authenticated, address, login } = useAuth();
  const client = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const registry = registryAddress();
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState<null | "transfer" | "recall">(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = derivedStatus(batch);
  const live = status === "active" || status === "reported";
  const me = address?.toLowerCase();
  const isHolder = !!me && batch.currentHolder.toLowerCase() === me;
  const isRegistrant = !!me && batch.registrant.toLowerCase() === me;
  const latest = transfers.at(-1);
  const pending = latest?.status === "proposed" ? latest : null;
  const isRecipient = !!me && !!pending && pending.to.toLowerCase() === me;

  async function run(fn: "proposeTransfer" | "acceptTransfer" | "cancelTransfer" | "recallBatch", args: readonly unknown[]) {
    if (!registry || !client) return;
    setBusy(true);
    setError(null);
    try {
      const hash = await writeContractAsync({ address: registry, abi: batchRegistryAbi, functionName: fn, args } as never);
      await client.waitForTransactionReceipt({ hash });
      await fetch("/api/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ txHash: hash }) });
      setOpen(null);
      setTo("");
      setReason("");
      onChanged();
    } catch (e) {
      setError(friendlyTxError(e));
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="rounded-3xl bg-white/90 p-5 text-sm shadow-sm ring-1 ring-line">
        <p className="text-ink-600">Do you hold or produce this batch? Sign in to manage it.</p>
        <Button className="mt-3" variant="secondary" onClick={() => login()}>Sign in</Button>
      </div>
    );
  }
  if (!live || (!isHolder && !isRecipient && !isRegistrant)) return null;
  if (!registry) return null;

  return (
    <div className="space-y-3 rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line">
      <h2 className="font-display text-2xl">Manage this batch</h2>

      {isRecipient && pending && (
        <div className="rounded-2xl bg-brand-100/70 p-4">
          <p className="text-sm">{shortAddr(pending.from)} wants to hand this batch to you.</p>
          <Button className="mt-3" loading={busy} icon={<UserCheck className="h-4 w-4" />} onClick={() => run("acceptTransfer", [batch.batchId])}>Accept custody</Button>
        </div>
      )}

      {isHolder && pending && !isRecipient && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-neutral-100 p-4 text-sm">
          <span>Waiting for {shortAddr(pending.to)} to accept.</span>
          <Button variant="ghost" loading={busy} icon={<X className="h-4 w-4" />} onClick={() => run("cancelTransfer", [batch.batchId])}>Cancel hand-over</Button>
        </div>
      )}

      {isHolder && !pending && open !== "transfer" && (
        <Button variant="secondary" icon={<HandCoins className="h-4 w-4" />} onClick={() => setOpen("transfer")}>Hand over to someone</Button>
      )}
      {isHolder && !pending && open === "transfer" && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (isAddress(to)) void run("proposeTransfer", [batch.batchId, to]); }}>
          <label className="block text-sm font-semibold">
            Their wallet address
            <input value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="0x…" spellCheck={false} className="mt-2 block h-12 w-full rounded-full border border-line bg-white px-5 font-mono text-sm outline-none focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500" />
          </label>
          <p className="text-xs text-ink-600">They&apos;ll need to accept before custody changes. Ask them to share the address from their Trace account.</p>
          <div className="flex gap-2">
            <Button type="submit" loading={busy} disabled={!isAddress(to)}>Send hand-over</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {isRegistrant && open !== "recall" && (
        <Button variant="ghost" className="!text-danger-600 hover:!bg-danger-100" icon={<Ban className="h-4 w-4" />} onClick={() => setOpen("recall")}>Recall this batch</Button>
      )}
      {isRegistrant && open === "recall" && (
        <form className="space-y-3 rounded-2xl bg-danger-100/60 p-4" onSubmit={(e) => { e.preventDefault(); if (reason.trim().length >= 5) void run("recallBatch", [batch.batchId, keccak256(toBytes(reason.trim())) as Hex]); }}>
          <label className="block text-sm font-semibold">
            Why are you recalling it?
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} className="mt-2 block h-20 w-full resize-none rounded-2xl border border-line bg-white px-4 py-3 text-sm font-normal outline-none focus:border-brand-700" />
          </label>
          <p className="text-xs text-ink-600">Recalling is permanent. Buyers who scan will be told not to use it.</p>
          <div className="flex gap-2">
            <Button type="submit" variant="danger" loading={busy} disabled={reason.trim().length < 5}>Recall batch</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(null)}>Keep it</Button>
          </div>
        </form>
      )}

      {busy && <p className="flex items-center gap-2 text-sm text-ink-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Waiting for confirmation…</p>}
      {error && <p role="alert" className="text-sm text-danger-600">{error}</p>}
    </div>
  );
}
