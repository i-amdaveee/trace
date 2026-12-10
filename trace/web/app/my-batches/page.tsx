"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LogOut, Package, Plus } from "lucide-react";
import { BatchCard } from "@/components/batch-card";
import { FlowBackground } from "@/components/flow-background";
import { Button, buttonClass, EmptyState, Skeleton } from "@/components/ui";
import { listBatches, pendingFor, type BatchRow } from "@/lib/batches";
import { shortAddr } from "@/lib/format";
import { useAuth } from "@/lib/use-auth";
import { DEV, demoBatch } from "@/lib/demo";

const DEMO_MINE: BatchRow[] = [demoBatch, { ...demoBatch, batchId: "0x" + "cd34".repeat(16), productName: "Cold-pressed Olive Oil", producerName: "Terra Verde", numUnits: 60, flagCount: 2 }];
const DEMO_WAITING: BatchRow[] = [{ ...demoBatch, batchId: "0x" + "ef56".repeat(16), productName: "Shea Butter Balm", producerName: "Savanna Co.", numUnits: 200 }];

function MyBatchesInner() {
  const auth = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const preview = DEV && search?.get("preview") === "1"; // development-only design preview
  const { ready, login, logout } = auth;
  const authenticated = auth.authenticated || preview;
  const address = preview ? demoBatch.currentHolder : auth.address;
  const [loadedMine, setMine] = useState<BatchRow[] | null>(null);
  const [loadedWaiting, setWaiting] = useState<BatchRow[]>([]);
  const mine = preview ? DEMO_MINE : loadedMine;
  const waiting = preview ? DEMO_WAITING : loadedWaiting;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preview || !address) return;
    Promise.all([listBatches({ mine: address }), pendingFor(address)])
      .then(([m, w]) => {
        setMine(m);
        setWaiting(w);
      })
      .catch((e: Error) => setError(e.message));
  }, [address, preview]);

  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate min-h-svh px-4 pt-32 pb-16">
        <FlowBackground />
        <div className="relative z-10 mx-auto max-w-2xl">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-5xl tracking-tight sm:text-6xl">My <em className="text-brand-700">batches</em></h1>
              {address && <p className="mt-1 text-sm text-ink-600">Wallet <span className="font-mono">{shortAddr(address)}</span></p>}
            </div>
            {authenticated && <Link href="/register" className={buttonClass("primary")}><Plus className="h-4 w-4" aria-hidden /> Register a batch</Link>}
          </div>

          {ready && !authenticated && (
            <div className="mt-8 rounded-[2rem] bg-white/90 p-8 text-center backdrop-blur">
              <Package className="mx-auto mb-3 h-10 w-10 text-brand-700" aria-hidden />
              <h2 className="font-display text-3xl">Sign in to see your batches</h2>
              <Button className="mt-5" onClick={() => login()}>Sign in</Button>
            </div>
          )}

          {authenticated && (
            <div className="mt-8 space-y-6">
              {error && <p role="alert" className="rounded-2xl bg-danger-100 p-4 text-sm text-danger-600">{error}</p>}

              {waiting.length > 0 && (
                <div>
                  <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-600">Waiting for you to accept</h2>
                  <div className="space-y-3">{waiting.map((b) => <BatchCard key={b.batchId} b={b} note="Open to accept custody" />)}</div>
                </div>
              )}

              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-600">Yours</h2>
                <div className="space-y-3">
                  {!mine && !error && [0, 1].map((i) => <Skeleton key={i} className="h-24 !bg-white/70" />)}
                  {mine && mine.length === 0 && (
                    <div className="rounded-[2rem] bg-white/90 p-6 backdrop-blur">
                      <EmptyState icon={Package} title="No batches yet" description="Register your first batch to get QR codes for your products." buttonText="Register a batch" onAction={() => router.push("/register")} />
                    </div>
                  )}
                  {mine?.map((b) => <BatchCard key={b.batchId} b={b} note={b.registrant.toLowerCase() !== address?.toLowerCase() ? "Handed over to you" : undefined} />)}
                </div>
              </div>

              <button onClick={() => logout()} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900"><LogOut className="h-4 w-4" aria-hidden /> Sign out</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function MyBatchesPage() {
  return (
    <Suspense>
      <MyBatchesInner />
    </Suspense>
  );
}
