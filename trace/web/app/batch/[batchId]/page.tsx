"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BadgeCheck, ExternalLink, Flag, PackageSearch } from "lucide-react";
import { BatchActions } from "@/components/batch-actions";
import { ScanActivityCard } from "@/components/scan-activity";
import { FlowBackground } from "@/components/flow-background";
import { Badge, buttonClass, Skeleton } from "@/components/ui";
import { derivedStatus, getBatch, STATUS_HELP, STATUS_LABEL, type BatchRow, type TransferRow } from "@/lib/batches";
import { EXPLORER } from "@/lib/chain";
import { fmtDate, shortAddr, shortId } from "@/lib/format";
import { DEV, demoBatch, demoTransfers } from "@/lib/demo";
import { producerRecord, profileByWallet, type PublicProfile } from "@/lib/profile";

type Loaded = { batch: BatchRow; transfers: TransferRow[] } | null;

export default function BatchDetailPage() {
  const batchId = useParams<{ batchId: string }>()?.batchId ?? "";
  const isDemo = DEV && batchId === "demo";
  const [data, setData] = useState<Loaded | undefined>(isDemo ? { batch: demoBatch, transfers: demoTransfers } : undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (isDemo) return;
    getBatch(batchId).then(setData).catch((e: Error) => setError(e.message));
  }, [batchId, isDemo]);
  useEffect(load, [load]);

  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate min-h-svh px-4 pt-32 pb-16">
        <FlowBackground />
        <div className="relative z-10 mx-auto max-w-2xl space-y-4">
          <Link href="/batches" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-900 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> All batches</Link>

          {error && <p role="alert" className="rounded-2xl bg-danger-100 p-4 text-sm text-danger-600">{error}</p>}
          {data === undefined && !error && <Skeleton className="h-64 !bg-white/70" />}
          {data === null && (
            <div className="rounded-[2rem] bg-white/90 p-8 text-center backdrop-blur">
              <PackageSearch className="mx-auto mb-3 h-10 w-10 text-ink-600" aria-hidden />
              <h1 className="font-display text-3xl">We can&apos;t find this batch</h1>
              <p className="mt-2 text-sm text-ink-600">It may not be registered, or the code may have a typo.</p>
              <Link href="/scan" className={`${buttonClass("primary")} mt-5`}>Scan a product</Link>
            </div>
          )}

          {data && <Detail {...data} onChanged={load} />}
        </div>
      </section>
    </div>
  );
}

function Detail({ batch, transfers, onChanged }: { batch: BatchRow; transfers: TransferRow[]; onChanged: () => void }) {
  const s = derivedStatus(batch);
  const [producer, setProducer] = useState<{ profile: PublicProfile | null; batches: number; recalled: number } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([profileByWallet(batch.registrant), producerRecord(batch.registrant)])
      .then(([profile, r]) => live && setProducer({ profile, ...r }))
      .catch(() => undefined);
    return () => { live = false; };
  }, [batch.registrant]);
  const host = producer?.profile?.website ? new URL(producer.profile.website).hostname : null;
  return (
    <>
      <div className="overflow-hidden rounded-[2rem] bg-white/90 p-6 shadow-[0_30px_80px_-30px_rgba(15,61,46,0.35)] backdrop-blur sm:p-8">
        {batch.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={batch.photo} alt={batch.productName} className="-mx-6 -mt-6 mb-5 h-56 w-[calc(100%+3rem)] max-w-none object-cover sm:-mx-8 sm:-mt-8 sm:h-72 sm:w-[calc(100%+4rem)]" />
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Badge variant={s}>{STATUS_LABEL[s]}</Badge><span className="text-sm text-ink-600">{STATUS_HELP[s]}</span></div>
        <h1 className="font-display mt-3 text-4xl leading-tight tracking-tight sm:text-5xl">{batch.productName}</h1>
        <p className="mt-1 text-ink-600">by {batch.producerName}</p>
        {producer && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
            {producer.profile?.website_verified && host && (
              <a href={producer.profile.website ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-success-600"><BadgeCheck className="h-4 w-4" aria-hidden /> Verified website · {host}</a>
            )}
            {producer.profile?.trace_approved && <span className="inline-flex items-center gap-1 font-semibold text-brand-700"><BadgeCheck className="h-4 w-4" aria-hidden /> Approved by Trace</span>}
            {producer.profile && <span>@{producer.profile.username}</span>}
            <span>{producer.batches} {producer.batches === 1 ? "batch" : "batches"} registered{producer.recalled > 0 ? ` · ${producer.recalled} recalled` : ""}</span>
          </p>
        )}
        {batch.description && <p className="mt-4 max-w-prose">{batch.description}</p>}

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-3xl bg-brand-100/60 p-5 text-sm sm:grid-cols-4">
          <Fact k="Category" v={batch.category} />
          <Fact k="Units" v={String(batch.numUnits)} />
          <Fact k="Registered" v={fmtDate(batch.createdAt)} />
          <Fact k="Expires" v={batch.expiry > 0 ? fmtDate(batch.expiry) : "Never"} />
        </dl>

        {batch.flagCount > 0 && (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-warning-100 px-4 py-3 text-sm text-warning-700">
            <Flag className="h-4 w-4 shrink-0" aria-hidden /> {batch.flagCount} {batch.flagCount === 1 ? "report" : "reports"} from different devices.
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
          <Link href={`/scan?batch=${batch.batchId}`} className={buttonClass("secondary")}>Check this batch</Link>
          <Link href={`/report-fake?batch=${batch.batchId}`} className="font-semibold text-brand-700 underline">Report a problem</Link>
        </div>
      </div>

      <BatchActions batch={batch} transfers={transfers} onChanged={onChanged} />

      <ScanActivityCard batch={batch} />

      <div className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-line backdrop-blur">
        <h2 className="font-display text-2xl">Custody trail</h2>
        <ol className="mt-4 space-y-0">
          <Step title="Registered" who={batch.registrant} when={fmtDate(batch.createdAt)} last={transfers.length === 0} />
          {transfers.map((t, i) => (
            <Step
              key={t.id}
              title={t.status === "proposed" ? `Handed over to ${shortAddr(t.to)}` : t.status === "accepted" ? `Accepted by ${shortAddr(t.to)}` : "Hand-over cancelled"}
              who={t.status === "accepted" ? t.to : t.from}
              when={fmtDate(t.createdAt)}
              tx={t.txHash}
              dim={t.status === "cancelled"}
              last={i === transfers.length - 1}
            />
          ))}
        </ol>
        <p className="mt-4 text-xs text-ink-600">Held now by <span className="font-mono">{shortAddr(batch.currentHolder)}</span> · Batch <span className="font-mono">{shortId(batch.batchId)}</span></p>
      </div>
    </>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>;
}

function Step({ title, who, when, tx, last, dim }: { title: string; who: string; when: string; tx?: string | null; last?: boolean; dim?: boolean }) {
  return (
    <li className="flex gap-4">
      <div className="flex flex-col items-center">
        <span className={`mt-1.5 h-3 w-3 rounded-full ${dim ? "bg-line" : "bg-brand-700"}`} />
        {!last && <span className="w-px flex-1 bg-line" />}
      </div>
      <div className={`pb-5 ${dim ? "opacity-60" : ""}`}>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-ink-600">
          <span className="font-mono">{shortAddr(who)}</span> · {when}
          {tx && <a href={`${EXPLORER}/tx/${tx}`} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-0.5 underline"><ExternalLink className="h-3 w-3" aria-hidden /> record</a>}
        </p>
      </div>
    </li>
  );
}
