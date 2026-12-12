"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePrivy } from "@privy-io/react-auth";
import { ImagePlus, Loader2, X } from "lucide-react";
import { prepareImage, uploadPhoto } from "@/lib/photo-client";

/** Optional product photo. The picture is shrunk in the browser, uploaded, and the returned link goes into the batch details. */
export function PhotoPicker({ value, onChange }: { value: string | null; onChange: (url: string | null) => void }) {
  const { getAccessToken } = usePrivy();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await prepareImage(file);
      onChange(await uploadPhoto(blob, await getAccessToken()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload didn't work. Please try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <p className="text-[14px] font-semibold">Product photo (optional)</p>
      <input ref={input} type="file" accept="image/*" className="sr-only" aria-label="Choose a product photo" onChange={(e) => void pick(e.target.files?.[0])} />
      <AnimatePresence mode="wait" initial={false}>
        {value ? (
          <motion.div key="has" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="relative mt-2 overflow-hidden rounded-2xl border border-line bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Your product" className="h-48 w-full object-cover" />
            <button type="button" aria-label="Remove photo" onClick={() => onChange(null)} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink-900 shadow hover:bg-white"><X className="h-4 w-4" aria-hidden /></button>
          </motion.div>
        ) : (
          <motion.button key="none" type="button" disabled={busy} onClick={() => input.current?.click()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-2 flex h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-700/40 bg-brand-100/40 text-sm font-semibold text-brand-900 transition-colors hover:bg-brand-100/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent-500">
            {busy ? <><Loader2 className="h-6 w-6 animate-spin" aria-hidden /> Uploading…</> : <><ImagePlus className="h-6 w-6" aria-hidden /> Add a photo<span className="text-xs font-normal text-ink-600">Buyers compare it with the pack in their hands</span></>}
          </motion.button>
        )}
      </AnimatePresence>
      {error && <p role="alert" className="mt-2 text-sm text-danger-600">{error}</p>}
    </div>
  );
}
