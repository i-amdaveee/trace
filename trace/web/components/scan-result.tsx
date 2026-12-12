"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Clock, SearchX, CircleAlert, RotateCcw, Flag, ShieldCheck, Copy, Ban } from "lucide-react";
import Link from "next/link";
import type { ScanResult } from "@/lib/scan";
import { buttonClass } from "@/components/ui";

const tones = {
  claimed: { Icon: ShieldCheck, ring: "bg-success-100 text-success-600", head: "This unit is genuine.", sub: "You're the first to scan it. It's now marked as used, so a copy of this code won't pass." },
  already_claimed: { Icon: Copy, ring: "bg-warning-100 text-warning-700", head: "This code was already used.", sub: "Someone scanned it before you. If that was the shop, or someone you know, it can be fine. If you didn't expect it, be careful: this pack may be a copy." },
  claimed_by_you: { Icon: ShieldCheck, ring: "bg-success-100 text-success-600", head: "This unit is genuine.", sub: "You checked it earlier on this device. The code stays marked as used, so a copy of it can't pass." },
  invalid_code: { Icon: Ban, ring: "bg-danger-100 text-danger-600", head: "This code isn't valid.", sub: "The batch is real, but this code doesn't belong to any unit in it. The pack may be fake." },
  recalled: { Icon: Ban, ring: "bg-danger-100 text-danger-600", head: "This batch was recalled.", sub: "The producer has pulled it. Please don't use this product." },
  verified: { Icon: CheckCircle2, ring: "bg-success-100 text-success-600", head: "This batch is registered.", sub: "Its details match the public record." },
  reported: { Icon: AlertTriangle, ring: "bg-warning-100 text-warning-700", head: "Be careful with this one.", sub: "Other people have reported a problem with this batch." },
  expired: { Icon: Clock, ring: "bg-neutral-100 text-neutral-600", head: "This batch has expired.", sub: "It was registered, but it is past its expiry date." },
  not_found: { Icon: SearchX, ring: "bg-danger-100 text-danger-600", head: "We can't find this batch.", sub: "It isn't in the record. If you bought it as genuine, treat it with caution." },
  error: { Icon: CircleAlert, ring: "bg-neutral-100 text-neutral-600", head: "Something went wrong.", sub: "" },
} as const;

/** "5 hours ago", "3 days ago". */
function ago(sec: number) {
  const d = Math.max(0, Math.floor(Date.now() / 1000) - sec);
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (d < 86400) return `${Math.floor(d / 3600)} h ago`;
  return `${Math.floor(d / 86400)} days ago`;
}

function short(addr: string) {
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}

export function ScanResultView({ result, onReset }: { result: ScanResult; onReset: () => void }) {
  const tone = tones[result.status];
  const sub = result.status === "error" ? result.message : tone.sub;
  const first = result.status === "already_claimed" || result.status === "claimed_by_you" ? result.claimedAt : undefined;
  const when = first ? `${new Date(first * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} (${ago(first)})` : null;
  const batch = "batch" in result ? result.batch : null;
  const good = result.status === "claimed" || result.status === "claimed_by_you" || result.status === "verified";
  const warn = result.status === "already_claimed" || result.status === "recalled" || result.status === "invalid_code" || result.status === "reported";

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={result.status}
        initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <span className="relative mx-auto mb-5 inline-flex h-16 w-16">
          {good && <motion.span aria-hidden initial={{ scale: 1, opacity: 0.45 }} animate={{ scale: 2.1, opacity: 0 }} transition={{ duration: 1.1, delay: 0.25, ease: "easeOut" }} className={`absolute inset-0 rounded-full ${tone.ring}`} />}
          <motion.span
            initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
            animate={warn ? { scale: 1, rotate: [0, -8, 8, -5, 5, 0], opacity: 1 } : { scale: 1, rotate: 0, opacity: 1 }}
            transition={warn ? { duration: 0.7, delay: 0.2 } : { type: "spring", stiffness: 320, damping: 14, delay: 0.1 }}
            className={`relative inline-flex h-16 w-16 items-center justify-center rounded-full ${tone.ring}`}
          >
            <tone.Icon className="h-8 w-8" aria-hidden />
          </motion.span>
        </span>
        <h2 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{tone.head}</h2>
        {sub && <p className="mx-auto mt-3 max-w-sm text-ink-600">{sub}</p>}
        {when && <p className="mt-1 text-sm text-ink-600">{result.status === "claimed_by_you" ? "You first scanned it" : "First scanned"} {when}</p>}

        {batch && (
          <dl className="mx-auto mt-7 max-w-sm space-y-3 overflow-hidden rounded-3xl bg-brand-100/60 p-5 text-left text-sm">
            {batch.photo && (
              <div className="-mx-5 -mt-5 mb-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={batch.photo} alt={`Official photo of ${batch.productName}`} className="h-44 w-full object-cover" />
                <p className="bg-white/70 px-5 py-1.5 text-xs text-ink-600">Official photo from the maker. Does your pack match?</p>
              </div>
            )}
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

        {result.status === "verified" && result.note && (
          <p className="mx-auto mt-4 max-w-sm text-xs text-ink-600">{result.note}</p>
        )}

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button onClick={onReset} className={buttonClass("primary")}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Scan another
          </button>
          {batch && (
            <Link href={`/report-fake?batch=${batch.batchId}`} className={buttonClass("ghost")}>Report a problem</Link>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
