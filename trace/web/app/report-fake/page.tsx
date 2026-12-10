"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Flag } from "lucide-react";
import { GlassCard, PageShell } from "@/components/page-shell";
import { Button, buttonClass, Field } from "@/components/ui";
import { deviceId } from "@/lib/device";
import { parseScan } from "@/lib/scan";

function Report() {
  const preset = useSearchParams()?.get("batch") ?? "";
  const [code, setCode] = useState(preset);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const target = parseScan(code);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: target.batchId, deviceId: deviceId(), reason }),
      });
      const out = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(out.message ?? "We couldn't send your report. Please try again.");
      setState("done");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <GlassCard className="text-center">
        <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-success-100 text-success-600"><Check className="h-7 w-7" aria-hidden /></span>
        <h1 className="font-display text-4xl tracking-tight">Thank you</h1>
        <p className="mx-auto mt-3 max-w-xs text-ink-600">Your report is in. When several different people report the same batch, buyers who scan it see a warning.</p>
        <Link href="/" className={`${buttonClass("primary")} mt-6`}>Back home</Link>
      </GlassCard>
    );
  }

  return (
    <GlassCard>
      <Flag className="mb-3 h-8 w-8 text-warning-700" aria-hidden />
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Report a <em className="text-brand-700">problem</em></h1>
      <p className="mt-2 text-sm text-ink-600">Think a product is fake, tampered with, or not what it claims? Tell us. Reports are anonymous, and each device counts once per batch.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Batch code or link" placeholder="0x…" value={code} onChange={(e) => setCode(e.target.value)} error={code && !target ? "That doesn't look like a Trace code." : undefined} />
        <Field label="What looks wrong?" textarea maxChars={500} placeholder="e.g. The label is a different colour and the code was already used." value={reason} onChange={(e) => setReason(e.target.value)} helper="At least 10 characters." />
        {error && <p role="alert" className="text-sm text-danger-600">{error}</p>}
        <Button type="submit" className="w-full" loading={state === "sending"} disabled={!target || reason.trim().length < 10}>Send report</Button>
      </form>
    </GlassCard>
  );
}

export default function ReportFakePage() {
  return (
    <PageShell>
      <Suspense>
        <Report />
      </Suspense>
    </PageShell>
  );
}
