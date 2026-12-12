"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, Check, Eye, Hand, Package, PackagePlus, QrCode as QrIcon, ScanLine, ShieldCheck, Store, Truck } from "lucide-react";
import { FlowBackground } from "@/components/flow-background";
import { Reveal } from "@/components/reveal";
import { QrCode } from "@/components/qr-code";
import { ScanResultView } from "@/components/scan-result";
import { Badge, buttonClass } from "@/components/ui";
import { STATUS_HELP, STATUS_LABEL, type DerivedStatus } from "@/lib/batches";
import type { BatchInfo, ScanResult } from "@/lib/scan";

/* ---------- the journey of one unit ---------- */

/** Stable, made-up looking code fragment for the demo tiles (same on server and client). */
function demoCode(i: number) {
  let x = (i + 1) * 2654435761;
  return Array.from({ length: 6 }, () => "0123456789abcdef"[(x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0) % 16]).join("");
}

function Chapter({ n, title, body, children }: { n: number; title: string; body: string; children: React.ReactNode }) {
  return (
    <Reveal className="relative pb-16 last:pb-0">
      <span className="absolute -left-[2.9rem] top-1 grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-bold text-brand-900 shadow ring-1 ring-line sm:-left-[4.4rem] sm:h-9 sm:w-9 sm:text-sm">{n}</span>
      <h3 className="font-display text-3xl tracking-tight sm:text-4xl">{title}</h3>
      <p className="mt-2 max-w-md text-ink-600">{body}</p>
      <div className="mt-5">{children}</div>
    </Reveal>
  );
}

function Journey() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 65%", "end 55%"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const dotTop = useTransform(p, [0, 1], ["0%", "100%"]);

  return (
    <div ref={ref} className="relative ml-10 sm:ml-16">
      <div aria-hidden className="absolute -left-[1.55rem] top-0 bottom-0 w-px bg-btn/15 sm:-left-[2.55rem]" />
      <motion.div aria-hidden style={{ scaleY: p }} className="absolute -left-[1.55rem] top-0 bottom-0 w-[3px] origin-top rounded-full bg-gradient-to-b from-brand-700 to-accent-500 sm:-left-[2.6rem]" />
      <motion.div aria-hidden style={{ top: dotTop }} className="absolute -left-[1.55rem] z-10 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500 shadow-[0_0_0_6px_rgba(242,169,0,0.25)] sm:-left-[2.55rem]" />

      <Chapter n={1} title="A maker registers a batch" body="They describe the product once, say how many units there are, and confirm. The batch now exists on a public record that nobody can quietly edit.">
        <div className="rounded-3xl bg-white/90 p-5 shadow-sm ring-1 ring-line">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-900"><PackagePlus className="h-5 w-5" aria-hidden /></span>
            <div><p className="font-display text-xl leading-tight">Single-origin coffee 250g</p><p className="text-sm text-ink-600">Kilima Roasters · 24 units</p></div>
          </div>
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Some of the units in this batch">
            {Array.from({ length: 11 }, (_, i) => (
              <motion.li key={i} initial={{ opacity: 0, y: 10, scale: 0.9 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05, type: "spring", stiffness: 260, damping: 20 }} className="rounded-2xl bg-brand-100/70 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700">Unit {i + 1}</p>
                <p className="font-mono text-xs text-ink-900">{demoCode(i)}…</p>
              </motion.li>
            ))}
            <motion.li initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.6 }} className="grid place-items-center rounded-2xl border border-dashed border-brand-700/30 px-3 py-2 text-xs font-semibold text-brand-700">+13 more</motion.li>
          </ul>
        </div>
      </Chapter>

      <Chapter n={2} title="Every unit gets its own secret code" body="Trace makes one QR code per unit, like one per bag of coffee. No two are alike, and the codes can't be guessed. The maker prints them and sticks one on each pack.">
        <div className="flex items-center gap-4">
          <motion.div initial={{ rotate: -6, y: 10 }} whileInView={{ rotate: -3, y: 0 }} viewport={{ once: true }} className="w-28 rounded-2xl bg-white p-2 shadow-md ring-1 ring-line sm:w-32">
            <QrCode value="https://trace.example/scan?batch=0x…&code=unit-001" label="Example QR code" />
            <p className="mt-1 text-center text-[11px] font-semibold text-ink-600">Unit 1</p>
          </motion.div>
          <ArrowRight className="h-5 w-5 text-ink-600" aria-hidden />
          <div className="grid h-24 w-20 place-items-center rounded-2xl bg-white/90 ring-1 ring-line sm:h-28 sm:w-24"><Package className="h-9 w-9 text-brand-700" aria-hidden /></div>
        </div>
      </Chapter>

      <Chapter n={3} title="It travels, and every hand-over is recorded" body="When a batch moves from the maker to a distributor to a shop, the sender hands it over and the receiver accepts. The trail stays visible to anyone who checks.">
        <div className="flex flex-wrap items-center gap-2 rounded-3xl bg-white/90 p-4 ring-1 ring-line">
          {[{ I: PackagePlus, t: "Maker" }, { I: Truck, t: "Distributor" }, { I: Store, t: "Shop" }].map(({ I, t }, i) => (
            <div key={t} className="flex items-center gap-2">
              <motion.span initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.25 }} className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-2 text-sm font-semibold text-brand-900"><I className="h-4 w-4" aria-hidden /> {t} {i > 0 && <Check className="h-3.5 w-3.5 text-success-600" aria-hidden />}</motion.span>
              {i < 2 && <Hand className="h-4 w-4 text-ink-600" aria-hidden />}
            </div>
          ))}
        </div>
      </Chapter>

      <Chapter n={4} title="A buyer scans the code" body="Open the camera, point it at the QR code. There's nothing to install, no account to make and no wallet to understand.">
        <div className="relative w-44 overflow-hidden rounded-[2rem] border-[6px] border-ink-900 bg-white p-4 shadow-xl">
          <QrCode value="https://trace.example/scan?demo" label="QR code being scanned" />
          <motion.span aria-hidden className="absolute inset-x-3 h-0.5 rounded-full bg-accent-500 shadow-[0_0_12px_2px_rgba(242,169,0,0.7)]" animate={{ top: ["12%", "78%", "12%"] }} transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }} />
          <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-semibold text-ink-600"><ScanLine className="h-3.5 w-3.5" aria-hidden /> Scanning…</p>
        </div>
      </Chapter>

      <Chapter n={5} title="Trace answers in plain words" body="The first scan of a unit confirms it's genuine and marks that code as used. If the same code shows up again, something is off. Try each answer below.">
        <Link href="#try" className={buttonClass("secondary")}>See what buyers see <ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </Chapter>
    </div>
  );
}

/* ---------- try it ---------- */

const sample: BatchInfo = {
  batchId: "0x0000000000000000000000000000000000000000000000000000000000000000",
  productName: "Single-origin coffee 250g",
  category: "Food & drink",
  description: "Washed arabica from a single highland farm.",
  producerName: "Kilima Roasters",
  currentHolder: "0x2DC4Cc5625411167c781c85809fBC3BAB7480d28",
  numUnits: 24,
  expiry: 0,
  createdAt: "2026-12-11",
  flagCount: 0,
};

const scenarios: { key: string; label: string; result: ScanResult }[] = [
  { key: "first", label: "First scan", result: { status: "claimed", batch: sample } },
  { key: "you", label: "You, again", result: { status: "claimed_by_you", batch: sample, claimedAt: Math.floor(Date.now() / 1000) - 3600 * 26 } },
  { key: "again", label: "Someone else's", result: { status: "already_claimed", batch: sample, claimedAt: Math.floor(Date.now() / 1000) - 3600 * 5 } },
  { key: "recalled", label: "Recalled", result: { status: "recalled", batch: sample } },
  { key: "reported", label: "Reported", result: { status: "reported", batch: { ...sample, flagCount: 2 } } },
  { key: "unknown", label: "Not in the record", result: { status: "not_found" } },
];

function TryIt() {
  const [active, setActive] = useState(scenarios[0].key);
  const current = scenarios.find((s) => s.key === active)!;
  return (
    <div className="mx-auto max-w-2xl">
      <div role="tablist" aria-label="What the buyer scanned" className="flex flex-wrap justify-center gap-2">
        {scenarios.map((s) => (
          <button key={s.key} role="tab" aria-selected={active === s.key} onClick={() => setActive(s.key)} className="relative rounded-full px-4 py-2 text-sm font-semibold text-ink-900 outline-none focus-visible:ring-[3px] focus-visible:ring-accent-500">
            {active === s.key && <motion.span layoutId="try-pill" className="absolute inset-0 rounded-full bg-white shadow-sm ring-1 ring-line" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <span className="relative">{s.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-6 rounded-[2rem] bg-white/90 p-6 shadow-[0_30px_80px_-30px_rgba(15,61,46,0.35)] backdrop-blur sm:p-8">
        <div className="pointer-events-none select-none">
          <AnimatePresence mode="wait">
            <ScanResultView key={current.key} result={current.result} onReset={() => undefined} />
          </AnimatePresence>
        </div>
        <p className="mt-4 text-center text-xs text-ink-600">This is a sample. Nothing here is a real product.</p>
      </div>
    </div>
  );
}

/* ---------- labels ---------- */

const labels: DerivedStatus[] = ["active", "reported", "recalled", "expired"];

export default function HowItWorksPage() {
  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate overflow-hidden px-4 pt-36 pb-20 text-center">
        <FlowBackground />
        <div className="relative z-10 mx-auto max-w-2xl">
          <Reveal>
            <h1 className="font-display text-5xl leading-[1] tracking-tight sm:text-7xl">How <em className="text-brand-700">trace</em> works</h1>
            <p className="mx-auto mt-4 max-w-md text-lg text-ink-600">Follow one pack of coffee from the maker to your hands, and see how you can tell it&apos;s real.</p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-brand-900 backdrop-blur"><Eye className="h-4 w-4" aria-hidden /> Scroll to follow the unit</p>
          </Reveal>
        </div>
      </section>

      <section className="bg-paper px-4 py-20">
        <div className="mx-auto max-w-2xl"><Journey /></div>
      </section>

      <section id="try" className="relative isolate scroll-mt-24 px-4 py-24">
        <FlowBackground />
        <div className="relative z-10">
          <Reveal className="mx-auto mb-8 max-w-xl text-center">
            <h2 className="font-display text-4xl tracking-tight sm:text-5xl">What a buyer <em className="text-brand-700">sees</em></h2>
            <p className="mt-2 text-ink-600">Pick a situation. These are the answers Trace gives.</p>
          </Reveal>
          <TryIt />
        </div>
      </section>

      <section id="labels" className="scroll-mt-24 bg-deep px-4 py-24 text-on-dark">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <h2 className="font-display text-4xl tracking-tight sm:text-5xl">What the <em className="text-accent-500">labels</em> mean</h2>
            <p className="mt-2 max-w-md text-on-dark/60">You&apos;ll see these tags on batches across Trace.</p>
          </Reveal>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {labels.map((l, i) => (
              <Reveal key={l} delay={i * 0.06}>
                <div className="h-full rounded-3xl bg-on-dark/[0.07] p-5">
                  <Badge variant={l}>{STATUS_LABEL[l]}</Badge>
                  <p className="mt-3 text-on-dark/80">{STATUS_HELP[l]}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-10 grid gap-3 sm:grid-cols-2">
            <div className="rounded-3xl bg-on-dark/[0.07] p-5">
              <p className="flex items-center gap-2 font-semibold"><Hand className="h-4 w-4 text-accent-500" aria-hidden /> Hand over</p>
              <p className="mt-2 text-on-dark/70">The current holder passes the whole batch to someone else, such as a distributor or a shop. The receiver accepts it, and the move is recorded.</p>
            </div>
            <div className="rounded-3xl bg-on-dark/[0.07] p-5">
              <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-accent-500" aria-hidden /> Recall</p>
              <p className="mt-2 text-on-dark/70">Only the maker can pull a batch that has a defect or a safety problem. Anyone who scans it afterwards is told not to use it.</p>
            </div>
          </Reveal>

          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/scan" className={buttonClass("accent")}><QrIcon className="h-4 w-4" aria-hidden /> Scan a product</Link>
            <Link href="/register" className={buttonClass("secondary", "!bg-on-dark/10 !text-on-dark hover:!bg-on-dark/20")}>Register your products</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
