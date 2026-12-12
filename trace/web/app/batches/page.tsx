"use client";

import { useEffect, useMemo, useState } from "react";
import { Package, Search } from "lucide-react";
import { BatchCard } from "@/components/batch-card";
import { FlowBackground } from "@/components/flow-background";
import Link from "next/link";
import { buttonClass, EmptyState, Skeleton } from "@/components/ui";
import { listBatches, type BatchRow } from "@/lib/batches";

export default function BatchesPage() {
  const [rows, setRows] = useState<BatchRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    listBatches({ limit: 100 }).then(setRows).catch((e: Error) => setError(e.message));
  }, []);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter((b) => !t || [b.productName, b.producerName, b.category, b.batchId].some((v) => v.toLowerCase().includes(t)));
  }, [rows, q]);

  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate min-h-svh px-4 pt-32 pb-16">
        <FlowBackground />
        <div className="relative z-10 mx-auto max-w-2xl">
          <h1 className="font-display text-5xl tracking-tight sm:text-6xl">Registered <em className="text-brand-700">batches</em></h1>
          <p className="mt-2 max-w-md text-ink-600">Everything producers have registered on Trace. Open one to see its history. <Link href="/how-it-works#labels" className="font-semibold text-brand-700 underline">What do the labels mean?</Link></p>

          <label className="relative mt-6 block">
            <span className="sr-only">Search batches</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-600" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by product, producer or code" className="h-12 w-full rounded-full border border-line bg-white/90 pl-11 pr-4 outline-none backdrop-blur focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500" />
          </label>

          <div className="mt-6 space-y-3">
            {error && <p role="alert" className="rounded-2xl bg-danger-100 p-4 text-sm text-danger-600">{error}</p>}
            {!rows && !error && [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 !bg-white/70" />)}
            {rows && shown.length === 0 && (
              <div className="rounded-[2rem] bg-white/90 p-6 backdrop-blur">
                <EmptyState icon={Package} title={rows.length ? "No matches" : "No batches yet"} description={rows.length ? "Try a different search." : "Nothing has been registered yet. Be the first: register a batch and print its QR codes."}>
                  {!rows.length && (
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <Link href="/register" className={buttonClass("primary")}>Register a batch</Link>
                      <Link href="/scan" className={buttonClass("secondary")}>Scan a code</Link>
                    </div>
                  )}
                </EmptyState>
              </div>
            )}
            {shown.map((b) => <BatchCard key={b.batchId} b={b} />)}
          </div>
        </div>
      </section>
    </div>
  );
}
