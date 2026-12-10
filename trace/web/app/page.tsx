import Link from "next/link";
import { ScanLine, PackagePlus, ArrowLeftRight, ShieldCheck, QrCode } from "lucide-react";
import { buttonClass } from "@/components/ui";
import { FlowBackground } from "@/components/flow-background";
import { Reveal } from "@/components/reveal";

const steps = [
  { icon: PackagePlus, title: "Register", body: "A maker records a batch and gets one QR code per unit." },
  { icon: ArrowLeftRight, title: "Hand over", body: "Each change of hands is recorded, so the chain of custody stays visible." },
  { icon: QrCode, title: "Scan", body: "A buyer scans the unit. The code can be used once, and only once." },
  { icon: ShieldCheck, title: "Know", body: "Genuine, already claimed, or flagged. A clear answer in seconds." },
];

export default function Home() {
  return (
    <div className="relative left-1/2 -mt-10 w-screen -translate-x-1/2">
      {/* Hero */}
      <section className="relative isolate flex min-h-[max(46rem,calc(100svh-64px))] flex-col overflow-hidden">
        <FlowBackground />

        <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 pt-16 pb-56 md:grid-cols-[1.1fr_0.9fr] md:pt-24 md:pb-64">
          <Reveal>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-1 text-xs font-semibold text-brand-900 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-500" /> Demo on a test network
            </p>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.05] tracking-tight text-ink-900 sm:text-6xl">
              Is this product real?
              <span className="block text-brand-700">Scan to find out.</span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-ink-600">
              Trace lets makers prove their products are genuine, and lets anyone check in seconds.
            </p>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="rounded-[2rem] bg-white/90 p-7 shadow-[0_30px_80px_-30px_rgba(15,61,46,0.35)] backdrop-blur">
              <h2 className="text-center text-2xl font-semibold tracking-tight">
                <span className="text-brand-700">Check</span> a product
              </h2>
              <div className="mt-6 space-y-3">
                <Link href="/scan" className={buttonClass("accent", "w-full")}>
                  <ScanLine className="h-5 w-5" aria-hidden /> Scan a product
                </Link>
                <Link href="/sign-in" className={buttonClass("secondary", "w-full")}>
                  Sign in to register products
                </Link>
              </div>
              <p className="mt-4 text-center text-xs text-ink-600">No wallet or password needed to scan.</p>
            </div>
          </Reveal>
        </div>

        {/* giant wordmark, cropped by the section edge like the reference */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-0 select-none overflow-hidden text-center leading-none">
          <span className="block translate-y-[14%] text-[clamp(9rem,34vw,28rem)] font-semibold tracking-[-0.06em] text-white/95">
            trace
          </span>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-[#0b2e22] px-6 py-24 text-white">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            <h2 className="max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">From maker to buyer, one clear trail.</h2>
            <p className="mt-3 max-w-md text-sm text-white/60">
              Proof lives on a public record. The product details stay readable and simple.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={i * 0.08}>
                <div className={`h-full rounded-[1.75rem] p-6 transition-transform duration-500 hover:-translate-y-1 ${i === 2 ? "bg-white text-ink-900" : "bg-white/[0.06] text-white"}`}>
                  <span className={`mb-6 inline-flex h-11 w-11 items-center justify-center rounded-full ${i === 2 ? "bg-accent-500 text-ink-900" : "bg-white/10 text-accent-500"}`}>
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <p className={`text-xs font-semibold ${i === 2 ? "text-brand-700" : "text-accent-500"}`}>0{i + 1}</p>
                  <h3 className="mt-1 text-xl font-semibold">{title}</h3>
                  <p className={`mt-2 text-sm ${i === 2 ? "text-ink-600" : "text-white/60"}`}>{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
