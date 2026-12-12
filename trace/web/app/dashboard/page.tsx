"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { usePrivy } from "@privy-io/react-auth";
import { AlertTriangle, ArrowRight, BadgeCheck, Check, Circle, Inbox, LogOut, Package, Plus, ScanLine, Layers, QrCode } from "lucide-react";
import { BatchCard } from "@/components/batch-card";
import { FlowBackground } from "@/components/flow-background";
import { Reveal } from "@/components/reveal";
import { Button, buttonClass, Skeleton } from "@/components/ui";
import { listBatches, pendingFor, type BatchRow } from "@/lib/batches";
import { ago, summarize } from "@/lib/dashboard";
import { getMyProfile, type Profile } from "@/lib/profile";
import { getScansForBatches } from "@/lib/scans";
import { DEV, demoBatch } from "@/lib/demo";
import { useAuth } from "@/lib/use-auth";

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => `${Math.round(v)}${suffix}`);
  useEffect(() => {
    const c = animate(mv, to, { duration: 0.9, ease: "easeOut" });
    return () => c.stop();
  }, [to, mv]);
  return <motion.span>{text}</motion.span>;
}

function Tile({ icon: Icon, label, value, suffix, hint, tone = "plain" }: { icon: typeof Package; label: string; value: number; suffix?: string; hint?: string; tone?: "plain" | "warn" }) {
  return (
    <div className="rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line backdrop-blur">
      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${tone === "warn" && value > 0 ? "bg-warning-100 text-warning-700" : "bg-brand-100 text-brand-900"}`}><Icon className="h-4 w-4" aria-hidden /></span>
      <p className="font-display mt-3 text-5xl leading-none tracking-tight"><CountUp to={value} suffix={suffix} /></p>
      <p className="mt-1 text-sm font-semibold text-ink-900">{label}</p>
      {hint && <p className="text-xs text-ink-600">{hint}</p>}
    </div>
  );
}

const DEMO_MINE: BatchRow[] = [
  { ...demoBatch, productName: "Single-origin coffee 250g", numUnits: 24, photo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' fill='%23e6f2ec'/><circle cx='32' cy='32' r='18' fill='%230f3d2e'/><circle cx='32' cy='32' r='8' fill='%23f2a900'/></svg>" },
  { ...demoBatch, batchId: "0x" + "cd34".repeat(16), productName: "Vitamin C serum 30ml", numUnits: 10, flagCount: 2 },
  { ...demoBatch, batchId: "0x" + "ef56".repeat(16), productName: "Trail runner sneakers", numUnits: 8, status: "recalled" },
];
const DEMO_SCANS = { perBatch: { [demoBatch.batchId.toLowerCase()]: 9, ["0x" + "cd34".repeat(16)]: 4 }, recent: [{ batchId: demoBatch.batchId, at: new Date(Date.now() - 3 * 60_000).toISOString() }, { batchId: "0x" + "cd34".repeat(16), at: new Date(Date.now() - 5 * 3_600_000).toISOString() }] };

function DashboardInner() {
  const search = useSearchParams();
  const preview = DEV && search?.get("preview") === "1"; // development-only design preview
  const auth = useAuth();
  const { ready, logout } = auth;
  const authenticated = auth.authenticated || preview;
  const address = auth.address;
  const { getAccessToken } = usePrivy();
  const router = useRouter();

  const [loadedProfile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [loadedMine, setMine] = useState<BatchRow[] | null>(null);
  const [waiting, setWaiting] = useState<BatchRow[]>([]);
  const [loadedScans, setScans] = useState<{ perBatch: Record<string, number>; recent: { batchId: string; at: string }[] } | null>(null);
  const profile = preview ? ({ username: "kilima", email: "", company: "Kilima Roasters", website: "kilima.co.ke", contact: "", websiteVerified: true } as Profile) : loadedProfile;
  const mine = preview ? DEMO_MINE : loadedMine;
  const scans = preview ? DEMO_SCANS : loadedScans;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!preview && ready && !authenticated) router.replace("/sign-in?next=/dashboard");
  }, [preview, ready, authenticated, router]);

  useEffect(() => {
    if (preview || !ready || !authenticated || !address) return;
    let live = true;
    getAccessToken().then(getMyProfile).then((p) => live && setProfile(p)).catch(() => live && setProfile(null));
    Promise.all([listBatches({ mine: address }), pendingFor(address)])
      .then(async ([m, w]) => {
        if (!live) return;
        setMine(m);
        setWaiting(w);
        const s = await getScansForBatches(m.map((b) => b.batchId)).catch(() => null);
        if (live) setScans(s);
      })
      .catch((e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [preview, ready, authenticated, address, getAccessToken]);

  const summary = useMemo(() => (mine ? summarize(mine, scans?.perBatch ?? {}) : null), [mine, scans]);
  const names = useMemo(() => Object.fromEntries((mine ?? []).map((b) => [b.batchId.toLowerCase(), b.productName])), [mine]);
  const attention = summary ? waiting.length + summary.reported.length + summary.recalled.length : 0;

  const hello = profile?.company || (profile?.username ? `@${profile.username}` : "there");
  const checklist = [
    { done: !!profile, label: "Set up your profile", href: "/profile" },
    { done: !!profile?.websiteVerified, label: "Verify your website", href: "/profile", optional: true },
    { done: (mine?.length ?? 0) > 0, label: "Register your first batch", href: "/register" },
    { done: (summary?.scanned ?? 0) > 0, label: "Get your first unit scanned", href: "/how-it-works" },
  ];
  const doneCount = checklist.filter((c) => c.done).length;
  const loading = profile === undefined || (mine === null && !error);

  if (!preview && (!ready || !authenticated)) {
    return <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2"><section className="relative isolate min-h-svh"><FlowBackground /></section></div>;
  }

  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate min-h-svh px-4 pt-32 pb-20">
        <FlowBackground />
        <div className="relative z-10 mx-auto max-w-3xl space-y-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-ink-600">Dashboard</p>
                <h1 className="font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">Hello, <em className="text-brand-700">{hello}</em></h1>
                {profile?.websiteVerified && <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-success-600"><BadgeCheck className="h-4 w-4" aria-hidden /> Verified producer</p>}
              </div>
              <div className="flex gap-2">
                <Link href="/register" className={buttonClass("primary")}><Plus className="h-4 w-4" aria-hidden /> Register a batch</Link>
                <Link href="/scan" className={buttonClass("secondary")}><ScanLine className="h-4 w-4" aria-hidden /> Scan</Link>
              </div>
            </div>
          </Reveal>

          {error && <p role="alert" className="rounded-2xl bg-danger-100 p-4 text-sm text-danger-600">{error}</p>}

          {loading && !error ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 !bg-white/70" />)}</div>
          ) : summary && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile icon={Layers} label="Batches" value={summary.batches} />
              <Tile icon={QrCode} label="Units registered" value={summary.units} />
              <Tile icon={ScanLine} label="Units scanned" value={summary.scannedPct} suffix="%" hint={`${summary.scanned} of ${summary.units}`} />
              <Tile icon={AlertTriangle} label="Needs attention" value={attention} tone="warn" hint={attention ? "See below" : "All clear"} />
            </div>
          )}

          {summary && attention > 0 && (
            <Reveal>
              <div className="rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line backdrop-blur">
                <h2 className="font-display text-2xl">Needs your attention</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {waiting.map((b) => (
                    <li key={`w-${b.batchId}`}><Link href={`/batch/${b.batchId}`} className="flex items-center justify-between gap-3 rounded-2xl bg-brand-100/60 px-4 py-3 font-medium hover:bg-brand-100"><span className="flex items-center gap-2"><Inbox className="h-4 w-4 text-brand-700" aria-hidden /> {b.productName} is waiting for you to accept</span><ArrowRight className="h-4 w-4" aria-hidden /></Link></li>
                  ))}
                  {summary.reported.map((b) => (
                    <li key={`r-${b.batchId}`}><Link href={`/batch/${b.batchId}`} className="flex items-center justify-between gap-3 rounded-2xl bg-warning-100/70 px-4 py-3 font-medium hover:bg-warning-100"><span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning-700" aria-hidden /> {b.productName} has {b.flagCount} {b.flagCount === 1 ? "report" : "reports"}</span><ArrowRight className="h-4 w-4" aria-hidden /></Link></li>
                  ))}
                  {summary.recalled.map((b) => (
                    <li key={`c-${b.batchId}`}><Link href={`/batch/${b.batchId}`} className="flex items-center justify-between gap-3 rounded-2xl bg-danger-100/70 px-4 py-3 font-medium hover:bg-danger-100"><span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-danger-600" aria-hidden /> {b.productName} is recalled</span><ArrowRight className="h-4 w-4" aria-hidden /></Link></li>
                  ))}
                </ul>
              </div>
            </Reveal>
          )}

          {!loading && doneCount < checklist.length && (
            <Reveal>
              <div className="rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line backdrop-blur">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl">Get set up</h2>
                  <span className="text-sm font-semibold text-ink-600">{doneCount} of {checklist.length}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-100"><motion.div initial={{ width: 0 }} animate={{ width: `${(doneCount / checklist.length) * 100}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-gradient-to-r from-brand-700 to-accent-500" /></div>
                <ul className="mt-3 space-y-1">
                  {checklist.map((c) => (
                    <li key={c.label}>
                      <Link href={c.href} className="flex items-center gap-3 rounded-2xl px-2 py-2 text-sm hover:bg-brand-100/60">
                        {c.done ? <span className="grid h-6 w-6 place-items-center rounded-full bg-success-100 text-success-600"><Check className="h-3.5 w-3.5" aria-hidden /></span> : <Circle className="h-6 w-6 text-ink-600/40" aria-hidden />}
                        <span className={c.done ? "text-ink-600 line-through" : "font-medium"}>{c.label}{c.optional && !c.done ? " (optional)" : ""}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          )}

          {scans && scans.recent.length > 0 && (
            <Reveal>
              <div className="rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line backdrop-blur">
                <h2 className="font-display text-2xl">Recent scans</h2>
                <ul className="mt-3 divide-y divide-line text-sm">
                  {scans.recent.map((r, i) => (
                    <li key={`${r.at}-${i}`} className="flex items-center justify-between gap-3 py-2.5">
                      <Link href={`/batch/${r.batchId}`} className="font-medium hover:underline">{names[r.batchId.toLowerCase()] ?? "A batch"}</Link>
                      <span className="text-ink-600">{ago(r.at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          )}

          {mine && mine.length > 0 && (
            <Reveal>
              <div className="flex items-end justify-between"><h2 className="font-display text-2xl">Your latest batches</h2><Link href="/my-batches" className="text-sm font-semibold text-brand-700 underline">See all</Link></div>
              <div className="mt-3 space-y-3">{mine.slice(0, 3).map((b) => <BatchCard key={b.batchId} b={b} />)}</div>
            </Reveal>
          )}

          {mine && mine.length === 0 && (
            <Reveal>
              <div className="rounded-[2rem] bg-white/90 p-8 text-center backdrop-blur">
                <Package className="mx-auto mb-3 h-10 w-10 text-brand-700" aria-hidden />
                <h2 className="font-display text-3xl">Register your first batch</h2>
                <p className="mx-auto mt-2 max-w-sm text-ink-600">Describe a product, and Trace makes a unique QR code for every unit.</p>
                <Link href="/register" className={`${buttonClass("accent")} mt-5`}>Register a batch</Link>
              </div>
            </Reveal>
          )}

          <Button variant="ghost" icon={<LogOut className="h-4 w-4" />} onClick={() => logout()}>Sign out</Button>
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardInner />
    </Suspense>
  );
}
