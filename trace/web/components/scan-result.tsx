"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Clock, SearchX, CircleAlert, RotateCcw, Flag } from "lucide-react";
import Link from "next/link";
import type { ScanResult } from "@/lib/scan";
import { buttonClass } from "@/components/ui";

const tones = {
  verified: { Icon: CheckCircle2, ring: "bg-success-100 text-success-600", head: "This batch is registered.", sub: "Its details match the public record." },
  reported: { Icon: AlertTriangle, ring: "bg-warning-100 text-warning-700", head: "Be careful with this one.", sub: "Other people have reported a problem with this batch." },
  expired: { Icon: Clock, ring: "bg-neutral-100 text-neutral-600", head: "This batch has expired.", sub: "It was registered, but it is past its expiry date." },
  not_found: { Icon: SearchX, ring: "bg-danger-100 text-danger-600", head: "We can't find this batch.", sub: "It isn't in the record. If you bought it as genuine, treat it with caution." },
  error: { Icon: CircleAlert, ring: "bg-neutral-100 text-neutral-600", head: "Something went wrong.", sub: "" },
} as const;

function short(addr: string) {
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}

export function ScanResultView({ result, onReset }: { result: ScanResult; onReset: () => void }) {
  const tone = tones[result.status];
  const sub = result.status === "error" ? result.message : tone.sub;
  const batch = "batch" in result ? result.batch : null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={result.status}
        initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <span className={`mx-auto mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full ${tone.ring}`}>
          <tone.Icon className="h-8 w-8" aria-hidden />
        </span>
        <h2 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{tone.head}</h2>
        {sub && <p className="mx-auto mt-3 max-w-sm text-ink-600">{sub}</p>}

        {batch && (
          <dl className="mx-auto mt-7 max-w-sm space-y-3 rounded-3xl bg-brand-100/60 p-5 text-left text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">Product</dt>
              <dd className="font-display text-2xl">{batch.productName}</dd>
              {batch.description && <dd className="text-ink-600">{batch.description}</dd>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">Made by</dt>
                <dd className="font-medium">{batch.producerName}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">Held by</dt>
                <dd className="font-mono text-[13px]">{short(batch.currentHolder)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">Units</dt>
                <dd className="font-medium">{batch.numUnits}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">{batch.expiry > 0 ? "Expires" : "Expiry"}</dt>
                <dd className="font-medium">{batch.expiry > 0 ? new Date(batch.expiry * 1000).toLocaleDateString(undefined, { dateStyle: "medium" }) : "None"}</dd>
              </div>
            </div>
            {batch.flagCount > 0 && (
              <p className="flex items-center gap-2 text-warning-700">
                <Flag className="h-4 w-4" aria-hidden /> {batch.flagCount} {batch.flagCount === 1 ? "report" : "reports"} from different devices
              </p>
            )}
          </dl>
        )}

        {result.status === "verified" && (
          <p className="mx-auto mt-4 max-w-sm text-xs text-ink-600">
            Checking that this exact unit hasn&apos;t been claimed before switches on once the contract is live.
          </p>
        )}

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button onClick={onReset} className={buttonClass("primary")}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Scan another
          </button>
          <Link href="/report-fake" className={buttonClass("ghost")}>Report a problem</Link>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
