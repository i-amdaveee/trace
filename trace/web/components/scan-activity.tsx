"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ScanLine } from "lucide-react";
import type { BatchRow } from "@/lib/batches";
import { getScanActivity, type ScanActivity } from "@/lib/scans";
import { useAuth } from "@/lib/use-auth";

/** For the batch's maker and current holder: how many units have been scanned, and when. */
export function ScanActivityCard({ batch }: { batch: BatchRow }) {
  const { address } = useAuth();
  const me = address?.toLowerCase();
  const allowed = !!me && (batch.registrant.toLowerCase() === me || batch.currentHolder.toLowerCase() === me);
  const [data, setData] = useState<ScanActivity | null>(null);

  useEffect(() => {
    if (!allowed) return;
    let live = true;
    getScanActivity(batch.batchId).then((d) => live && setData(d)).catch(() => undefined);
    return () => { live = false; };
  }, [allowed, batch.batchId]);

  if (!allowed || !data) return null;
  const pct = batch.numUnits ? Math.min(100, Math.round((data.scanned / batch.numUnits) * 100)) : 0;

  return (
    <div className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-line backdrop-blur">
      <h2 className="font-display text-2xl">Scan activity</h2>
      <p className="mt-1 flex items-center gap-2 text-sm text-ink-600"><ScanLine className="h-4 w-4" aria-hidden /> {data.scanned} of {batch.numUnits} units scanned</p>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-brand-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Units scanned">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="h-full rounded-full bg-gradient-to-r from-brand-700 to-accent-500" />
      </div>
      {data.recent.length === 0 ? (
        <p className="mt-4 text-sm text-ink-600">No units scanned yet. When buyers scan a code, it will show up here.</p>
      ) : (
        <>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-600">Latest scans</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {data.recent.map((t, i) => (
              <li key={`${t}-${i}`} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-brand-700" />{new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
