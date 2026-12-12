"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { usePublicClient, useBalance, useWriteContract } from "wagmi";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Copy, Download, Loader2, Minus, PackagePlus, Plus, Printer, TriangleAlert } from "lucide-react";
import type { Hex } from "viem";
import { baseSepolia } from "viem/chains";
import { getMyProfile } from "@/lib/profile";
import { PhotoPicker } from "@/components/photo-picker";
import { CheckDraw } from "@/components/check-draw";
import { GlassCard, PageShell } from "@/components/page-shell";
import { QrCode } from "@/components/qr-code";
import { Button, buttonClass, Field, SelectField } from "@/components/ui";
import { batchRegistryAbi, computeBatchId, EXPLORER, registryAddress } from "@/lib/chain";
import { saveCodes } from "@/lib/device";
import { shortAddr } from "@/lib/format";
import { hashMetadata, validateMetadata, type BatchMetadata } from "@/lib/metadata";
import { buildBatchTree, generateSalt, generateUnitCodes, MAX_UNITS, unitLink } from "@/lib/units";
import { friendlyTxError } from "@/lib/tx-error";
import { useAuth } from "@/lib/use-auth";
import { DEV } from "@/lib/demo";
import { useSearchParams } from "next/navigation";

const CATEGORIES = ["Food & Drink", "Personal Care", "Household", "Health", "Electronics", "Clothing", "Other"];
const FAUCET = "https://www.alchemy.com/faucets/base-sepolia";
const STEPS = ["Product", "Units", "Review"];
const isFuture = (day: string) => new Date(`${day}T23:59:59`).getTime() > Date.now();
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

type Done = { batchId: Hex; codes: Hex[]; meta: BatchMetadata; txHash: Hex; saved: "saving" | "saved" | "failed"; leaves: Hex[] };

function RegisterInner() {
  const auth = useAuth();
  const search = useSearchParams();
  const preview = DEV && search?.get("preview") === "1"; // development-only design preview
  const { ready, login } = auth;
  const authenticated = auth.authenticated || preview;
  const address = auth.address ?? (preview ? ("0x71C7656EC7ab88b098defB751B7401B5f6d8976F" as const) : undefined);
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const { data: balance, refetch: refetchBalance } = useBalance({ address });
  const { getAccessToken } = usePrivy();
  const [fundFailed, setFundFailed] = useState(false);
  const [fundNote, setFundNote] = useState<string | null>(null);
  const [fundTry, setFundTry] = useState(0);
  const fundTried = useRef(false);
  const registry = registryAddress();

  const [step, setStep] = useState(0);
  const [m, setM] = useState<{ productName: string; category: string; description: string; producerName: string; photo: string | null }>({ productName: "", category: "", description: "", producerName: "", photo: null });
  const [units, setUnits] = useState(24);
  const [expiry, setExpiry] = useState("");
  const [stage, setStage] = useState<null | 0 | 1 | 2>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [copied, setCopied] = useState(false);
  const [minDate] = useState(tomorrow);

  const meta: BatchMetadata = useMemo(() => ({ ...m }), [m]);
  const stepError = useMemo(() => {
    if (step === 0) return validateMetadata(meta);
    if (step === 1) {
      if (!Number.isInteger(units) || units < 1 || units > MAX_UNITS) return `Choose between 1 and ${MAX_UNITS} units.`;
      if (expiry && !isFuture(expiry)) return "The expiry date must be in the future.";
    }
    return null;
  }, [step, meta, units, expiry]);

  // Prefill the producer name from the profile.
  useEffect(() => {
    if (preview || !auth.authenticated) return;
    getAccessToken()
      .then(getMyProfile)
      .then((p) => {
        const name = p?.company || p?.username;
        if (name) setM((cur) => (cur.producerName ? cur : { ...cur, producerName: name }));
      })
      .catch(() => undefined);
  }, [preview, auth.authenticated, getAccessToken]);

  const noFunds = balance !== undefined && balance.value === 0n;

  // New wallets get a little test ETH automatically, so producers never see a faucet.
  useEffect(() => {
    if (preview || !auth.authenticated || !address || !noFunds || fundTried.current) return;
    fundTried.current = true;
    (async () => {
      try {
        const token = await getAccessToken();
        const res = await fetch("/api/fund", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ address }) });
        const out = (await res.json().catch(() => ({}))) as { status?: string; error?: string; detail?: string };
        if (out.status === "funded" || out.status === "enough") await refetchBalance();
        else {
          setFundNote(out.detail ?? out.status ?? out.error ?? `HTTP ${res.status}`);
          setFundFailed(true);
        }
      } catch {
        setFundNote("Couldn't reach the server.");
        setFundFailed(true);
      }
    })();
  }, [preview, auth.authenticated, address, noFunds, fundTry, getAccessToken, refetchBalance]);
  const working = stage !== null;

  async function saveDetails(d: Pick<Done, "batchId" | "txHash" | "leaves" | "meta">) {
    setDone((cur) => (cur ? { ...cur, saved: "saving" } : cur));
    try {
      const res = await fetch("/api/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: d.batchId, metadata: d.meta, leaves: d.leaves, txHash: d.txHash }),
      });
      setDone((cur) => (cur ? { ...cur, saved: res.ok ? "saved" : "failed" } : cur));
    } catch {
      setDone((cur) => (cur ? { ...cur, saved: "failed" } : cur));
    }
  }

  async function register() {
    if (!registry || !address || !publicClient) return;
    setError(null);
    try {
      setStage(0);
      const salt = generateSalt();
      const codes = generateUnitCodes(units);
      const { leaves, root } = buildBatchTree(codes);
      const expirySec = expiry ? BigInt(Math.floor(new Date(`${expiry}T23:59:59`).getTime() / 1000)) : 0n;

      setStage(1);
      const txHash = await writeContractAsync({
        address: registry,
        abi: batchRegistryAbi,
        functionName: "registerBatch",
        args: [salt, hashMetadata(meta), root, expirySec],
        chainId: baseSepolia.id,
      });
      await publicClient.waitForTransactionReceipt({ hash: txHash });
      const batchId = computeBatchId(address, salt);

      // Keep the codes safe first: they exist nowhere else.
      saveCodes(batchId, { productName: meta.productName, codes, origin: window.location.origin });
      const d: Done = { batchId, codes, meta, txHash, leaves, saved: "saving" };
      setDone(d);
      setStage(2);
      await saveDetails(d);
    } catch (e) {
      setError(friendlyTxError(e, "Something went wrong while registering. Nothing was lost; please try again."));
    } finally {
      setStage(null);
    }
  }

  function downloadCsv() {
    if (!done) return;
    const rows = ["unit,link", ...done.codes.map((c, i) => `${i + 1},${unitLink(window.location.origin, done.batchId, c)}`)];
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `trace-${done.meta.productName.replace(/\W+/g, "-").toLowerCase()}-codes.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ---------- gates ---------- */
  if (!ready) return <Shell><Spinner label="Loading…" /></Shell>;
  if (!authenticated) {
    return (
      <Shell>
        <div className="text-center">
          <PackagePlus className="mx-auto mb-4 h-10 w-10 text-brand-700" aria-hidden />
          <h1 className="font-display text-4xl tracking-tight">Register a <em className="text-brand-700">batch</em></h1>
          <p className="mx-auto mt-3 max-w-xs text-ink-600">Sign in with your email or phone to register products and make QR codes for them.</p>
          <Button className="mt-6 w-full" onClick={() => login()}>Sign in to continue</Button>
        </div>
      </Shell>
    );
  }

  /* ---------- finished ---------- */
  if (done) {
    return (
      <Shell wide>
        <div className="text-center">
          <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-success-100 text-success-600"><CheckDraw className="h-7 w-7" /></span>
          <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Batch <em className="text-brand-700">registered</em></h1>
          <p className="mx-auto mt-2 max-w-md text-ink-600">{done.meta.productName} now has {done.codes.length} unique codes. Each QR code works for one unit.</p>
        </div>

        <div role="alert" className="mt-6 flex gap-3 rounded-2xl bg-accent-100 p-4 text-sm">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning-700" aria-hidden />
          <p><strong>Save these codes now.</strong> They&apos;re shown once and aren&apos;t stored on our side. Print or download them before you leave.</p>
        </div>

        {done.saved === "failed" && (
          <div role="alert" className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-danger-100 p-4 text-sm text-danger-600">
            <span>The batch is registered, but we couldn&apos;t save its details yet. Your codes are safe.</span>
            <button className="shrink-0 font-semibold underline" onClick={() => saveDetails(done)}>Try again</button>
          </div>
        )}
        {done.saved === "saving" && <p className="mt-3 text-center text-sm text-ink-600">Saving product details…</p>}

        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {done.codes.slice(0, 8).map((c, i) => (
            <li key={c} className="rounded-2xl bg-white p-2 shadow-sm ring-1 ring-line">
              <QrCode value={unitLink(window.location.origin, done.batchId, c)} label={`Unit ${i + 1} QR code`} />
              <p className="mt-1 text-center text-[11px] font-semibold text-ink-600">Unit {i + 1}</p>
            </li>
          ))}
        </ul>
        {done.codes.length > 8 && <p className="mt-2 text-center text-xs text-ink-600">…and {done.codes.length - 8} more on the printed sheet</p>}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={`/print-qr-sheet?batch=${done.batchId}`} className={buttonClass("primary")}><Printer className="h-4 w-4" aria-hidden /> Print QR sheet</Link>
          <button onClick={downloadCsv} className={buttonClass("secondary")}><Download className="h-4 w-4" aria-hidden /> Download codes</button>
        </div>
        <p className="mt-5 text-center text-sm">
          <Link href={`/batch/${done.batchId}`} className="font-semibold text-brand-700 underline">View this batch</Link>
          <span className="mx-2 text-ink-600">·</span>
          <a href={`${EXPLORER}/tx/${done.txHash}`} target="_blank" rel="noreferrer" className="text-ink-600 underline">See the record</a>
        </p>
      </Shell>
    );
  }

  /* ---------- working ---------- */
  if (working) {
    const labels = ["Creating secret codes", "Registering on the chain", "Saving product details"];
    return (
      <Shell>
        <h1 className="font-display text-center text-4xl tracking-tight">Registering…</h1>
        <p className="mx-auto mt-2 max-w-xs text-center text-sm text-ink-600">If a window opens asking you to confirm, approve it. This takes a few seconds.</p>
        <ol className="mt-6 space-y-3">
          {labels.map((l, i) => (
            <li key={l} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${i === stage ? "bg-brand-100" : "bg-muted/60"}`}>
              {i < (stage ?? 0) ? <Check className="h-5 w-5 text-success-600" aria-hidden /> : i === stage ? <Loader2 className="h-5 w-5 animate-spin text-brand-700" aria-hidden /> : <span className="h-5 w-5 rounded-full border border-line" />}
              <span className={i > (stage ?? 0) ? "text-ink-600" : "font-medium"}>{l}</span>
            </li>
          ))}
        </ol>
      </Shell>
    );
  }

  /* ---------- form ---------- */
  return (
    <Shell wide>
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Register a <em className="text-brand-700">batch</em></h1>
      <ol className="mt-5 flex gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={`h-1.5 rounded-full transition-colors duration-500 ${i <= step ? "bg-brand-900" : "bg-line"}`} />
            <p className={`mt-1.5 text-xs font-semibold ${i === step ? "text-ink-900" : "text-ink-600"}`}>{i + 1}. {s}</p>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="mt-6 space-y-4">
          {step === 0 && (
            <>
              <Field label="Product name" placeholder="e.g. Highland Honey, 500g" value={m.productName} maxChars={80} onChange={(e) => setM({ ...m, productName: e.target.value })} />
              <SelectField label="Category" value={m.category} onChange={(category) => setM({ ...m, category })} options={CATEGORIES} />
              <Field label="Producer or brand" placeholder="e.g. Mara Apiaries" value={m.producerName} maxChars={80} onChange={(e) => setM({ ...m, producerName: e.target.value })} />
              <PhotoPicker value={m.photo} onChange={(photo) => setM((cur) => ({ ...cur, photo }))} />
              <Field label="Description (optional)" textarea placeholder="What should a buyer know? Origin, harvest, ingredients…" value={m.description} maxChars={400} onChange={(e) => setM({ ...m, description: e.target.value })} />
            </>
          )}
          {step === 1 && (
            <>
              <div>
                <p className="text-[14px] font-semibold">How many units are in this batch?</p>
                <div className="mt-2 flex items-center gap-3">
                  <button type="button" aria-label="Fewer units" onClick={() => setUnits((u) => Math.max(1, (Number.isFinite(u) ? u : 1) - 1))} className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white hover:bg-brand-100"><Minus className="h-4 w-4" /></button>
                  <input inputMode="numeric" aria-label="Number of units" value={Number.isNaN(units) ? "" : units} onChange={(e) => setUnits(e.target.value === "" ? NaN : Number(e.target.value.replace(/\D/g, "")))} className="h-12 w-24 rounded-full border border-line bg-white text-center text-lg font-semibold outline-none focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500" />
                  <button type="button" aria-label="More units" onClick={() => setUnits((u) => Math.min(MAX_UNITS, (Number.isFinite(u) ? u : 0) + 1))} className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white hover:bg-brand-100"><Plus className="h-4 w-4" /></button>
                </div>
                <p className="mt-2 text-sm text-ink-600">Each unit gets its own QR code. Up to {MAX_UNITS} per batch.</p>
              </div>
              <label className="block text-[14px] font-semibold">
                Expiry date (optional)
                <input type="date" value={expiry} min={minDate} onChange={(e) => setExpiry(e.target.value)} className="mt-2 block h-12 w-full rounded-xl border border-line bg-white px-3 font-normal outline-none focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500" />
                <span className="mt-1 block text-sm font-normal text-ink-600">After this date the batch shows as expired. Leave blank for none.</span>
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <dl className="space-y-3 rounded-3xl bg-brand-100/60 p-5 text-sm">
                {m.photo && (
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.photo} alt="Your product" className="mb-1 h-28 w-full rounded-2xl object-cover" />
                  </div>
                )}
                <Row k="Product" v={m.productName} />
                <Row k="Category" v={m.category} />
                <Row k="Producer" v={m.producerName} />
                {m.description && <Row k="Description" v={m.description} />}
                <Row k="Units" v={String(units)} />
                <Row k="Expires" v={expiry ? new Date(`${expiry}T00:00:00`).toLocaleDateString(undefined, { dateStyle: "medium" }) : "Never"} />
              </dl>

              <div className="rounded-2xl border border-line bg-white p-4 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-600">Your wallet (test network)</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <code className="break-all font-mono text-[13px]">{address ? shortAddr(address) : "…"}</code>
                  {address && (
                    <button type="button" className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100" onClick={async () => { await navigator.clipboard?.writeText(address).catch(() => undefined); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span key={copied ? "c" : "n"} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.15 }} className="inline-flex items-center gap-1">
                          {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />} {copied ? "Copied" : "Copy"}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  )}
                </div>
                {noFunds && !fundFailed && !preview && <p className="mt-2 flex items-center gap-2 text-ink-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Setting up your account…</p>}
                {noFunds && fundFailed && !preview && (
                  <div className="mt-2 text-ink-600">
                    <p>We couldn&apos;t finish setting up your account just now.</p>
                    <button type="button" className="mt-2 font-semibold text-brand-700 underline" onClick={() => { fundTried.current = false; setFundFailed(false); setFundNote(null); setFundTry((n) => n + 1); }}>Try again</button>
                    {DEV && fundNote && <span className="mt-1 block text-xs">Dev note: {fundNote} · <a className="underline" href={FAUCET} target="_blank" rel="noreferrer">test ETH faucet</a></span>}
                  </div>
                )}
                {noFunds && preview && <p className="mt-2 text-warning-700">Preview: no test ETH (the faucet link appears only in development).</p>}
              </div>

              {!registry && (
                <div role="status" className="flex gap-3 rounded-2xl bg-neutral-100 p-4 text-sm text-ink-600">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                  <p>Registration switches on once the contract address is set (<code>NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS</code>). You can fill everything in until then.</p>
                </div>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {(error || stepError) && (
        <p role="alert" className="mt-4 text-sm text-danger-600">{error ?? (step === 2 ? null : stepError)}</p>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" disabled={step === 0} onClick={() => { setError(null); setStep((s) => s - 1); }} className={`${buttonClass("ghost")} disabled:invisible`}><ArrowLeft className="h-4 w-4" aria-hidden /> Back</button>
        {step < 2 ? (
          <Button disabled={!!stepError} onClick={() => setStep((s) => s + 1)}>Continue <ArrowRight className="h-4 w-4" aria-hidden /></Button>
        ) : (
          <Button variant="accent" disabled={!registry || !address || (noFunds && !preview)} onClick={register}>Register batch</Button>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <PageShell width={wide ? "max-w-xl" : "max-w-md"}>
      <GlassCard>{children}</GlassCard>
    </PageShell>
  );
}
function Spinner({ label }: { label: string }) {
  return <div className="flex flex-col items-center gap-3 py-10 text-ink-600"><Loader2 className="h-7 w-7 animate-spin text-brand-700" aria-hidden /><p>{label}</p></div>;
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-4"><dt className="text-ink-600">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterInner />
    </Suspense>
  );
}
