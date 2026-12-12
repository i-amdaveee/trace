import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui";
import { derivedStatus, STATUS_HELP, STATUS_LABEL, type BatchRow } from "@/lib/batches";
import { fmtDate, shortId } from "@/lib/format";

export function BatchCard({ b, note }: { b: BatchRow; note?: string }) {
  const s = derivedStatus(b);
  return (
    <Link href={`/batch/${b.batchId}`} className="group flex items-center gap-4 rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      {b.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.photo} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-line" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display truncate text-2xl leading-tight">{b.productName}</h3>
          <span title={STATUS_HELP[s]}><Badge variant={s}>{STATUS_LABEL[s]}</Badge></span>
        </div>
        <p className="mt-1 truncate text-sm text-ink-600">{b.producerName} · {b.category} · {b.numUnits} units · {fmtDate(b.createdAt)}</p>
        <p className="mt-0.5 font-mono text-xs text-ink-600/80">{shortId(b.batchId)}</p>
        {note && <p className="mt-1 text-sm font-semibold text-brand-700">{note}</p>}
      </div>
      <ChevronRight className="ml-auto h-5 w-5 shrink-0 text-ink-600 transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
