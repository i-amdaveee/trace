"use client";

import { Suspense, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Printer, ShieldAlert } from "lucide-react";
import { QrCode } from "@/components/qr-code";
import { buttonClass } from "@/components/ui";
import { loadCodesRaw, parseCodes } from "@/lib/device";
import { shortId } from "@/lib/format";
import { unitLink } from "@/lib/units";
import type { Hex } from "viem";

function Sheet() {
  const batch = useSearchParams()?.get("batch") ?? "";
  // Codes live only in this browser's session storage. undefined = still on the server render.
  const raw = useSyncExternalStore(
    () => () => {},
    () => (batch ? loadCodesRaw(batch) : null),
    () => undefined,
  );
  const saved = useMemo(() => (raw === undefined ? undefined : parseCodes(raw)), [raw]);

  if (saved === undefined) return null;

  if (!saved) {
    return (
      <div className="mx-auto max-w-md rounded-[2rem] bg-white p-8 text-center shadow-sm ring-1 ring-line">
        <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-warning-700" aria-hidden />
        <h1 className="font-display text-3xl">Codes aren&apos;t on this device</h1>
        <p className="mt-3 text-sm text-ink-600">
          For safety, unit codes are never stored on our servers. They can only be printed from the browser you registered the batch in, right after registering. If you closed it, register a new batch to get fresh codes.
        </p>
        <Link href="/register" className={`${buttonClass("primary")} mt-6`}>Register a batch</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-4xl tracking-tight">QR sheet</h1>
          <p className="text-sm text-ink-600">{saved.codes.length} codes for {saved.productName}. Print, cut, and attach one to each unit.</p>
        </div>
        <button onClick={() => window.print()} className={buttonClass("primary")}><Printer className="h-4 w-4" aria-hidden /> Print</button>
      </div>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-3 print:gap-3">
        {saved.codes.map((c, i) => (
          <li key={c} className="break-inside-avoid rounded-2xl border border-line bg-white p-3 text-center print:rounded-none print:border-dashed">
            <QrCode value={unitLink(saved.origin, batch as Hex, c as Hex)} label={`Unit ${i + 1} QR code`} />
            <p className="mt-1 truncate text-sm font-semibold">{saved.productName}</p>
            <p className="text-xs text-ink-600">Unit {i + 1} of {saved.codes.length} · {shortId(batch)}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wide text-ink-600">Scan to check it&apos;s genuine</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PrintQRSheet() {
  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2 bg-white px-4 pt-32 pb-12 print:m-0 print:p-0">
      <div className="mx-auto max-w-4xl">
        <Suspense>
          <Sheet />
        </Suspense>
      </div>
    </div>
  );
}
