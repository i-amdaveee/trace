"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Tabs } from "@animate-ui/react/primitives/base-ui/tabs";
import { Camera, Keyboard, Loader2 } from "lucide-react";
import { FlowBackground } from "@/components/flow-background";
import { ScanResultView } from "@/components/scan-result";
import { Button } from "@/components/ui";
import { demoResult, parseScan, runScan, type ScanResult } from "@/lib/scan";

const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then((m) => m.Scanner), { ssr: false });

const tab =
  "relative z-10 flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-ink-600 outline-none transition-colors aria-selected:text-ink-900 focus-visible:ring-[3px] focus-visible:ring-accent-500";

function ScanFlow() {
  const params = useSearchParams();
  const [result, setResult] = useState<ScanResult | null>(() => {
    const demo = params?.get("demo"); // development-only preview of each result screen
    return demo && process.env.NODE_ENV !== "production" ? demoResult(demo) : null;
  });
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const lastScan = useRef("");

  const check = useCallback(async (raw: string) => {
    const target = parseScan(raw);
    if (!target) {
      setHint("That doesn't look like a Trace code. Try scanning the QR code again.");
      return;
    }
    setHint(null);
    setBusy(true);
    setResult(await runScan(target));
    setBusy(false);
  }, []);

  // Linked straight from a QR code (a link to /scan?batch=...), or a dev-only design preview.
  useEffect(() => {
    if (params?.get("demo") && process.env.NODE_ENV !== "production") return;
    const batch = params?.get("batch") ?? params?.get("b");
    if (batch) void Promise.resolve().then(() => check(window.location.href)); // linked straight from a QR code
  }, [params, check]);

  const reset = () => {
    setResult(null);
    setCode("");
    lastScan.current = "";
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-[2rem] bg-white/90 p-6 shadow-[0_30px_80px_-30px_rgba(15,61,46,0.35)] backdrop-blur sm:p-8">
      {busy ? (
        <div className="flex flex-col items-center gap-4 py-16 text-ink-600">
          <Loader2 className="h-8 w-8 animate-spin text-brand-700" aria-hidden />
          <p>Checking the record…</p>
        </div>
      ) : result ? (
        <ScanResultView result={result} onReset={reset} />
      ) : (
        <>
          <h1 className="font-display text-center text-4xl tracking-tight sm:text-5xl">
            Scan to <em className="text-brand-700">check</em>
          </h1>
          <p className="mx-auto mt-2 mb-6 max-w-xs text-center text-sm text-ink-600">
            Point your camera at the QR code on the product, or type the code in.
          </p>

          <Tabs.Root defaultValue="camera">
            <Tabs.List className="relative flex rounded-full bg-muted p-1" transition={{ type: "spring", stiffness: 300, damping: 30 }}>
              <Tabs.Tab value="camera" className={`${tab} aria-selected:bg-white aria-selected:shadow-sm`}>
                <Camera className="h-4 w-4" aria-hidden /> Camera
              </Tabs.Tab>
              <Tabs.Tab value="code" className={`${tab} aria-selected:bg-white aria-selected:shadow-sm`}>
                <Keyboard className="h-4 w-4" aria-hidden /> Enter code
              </Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="camera" className="pt-5">
              <div className="relative aspect-square overflow-hidden rounded-3xl bg-brand-900">
                <Scanner
                  onScan={(codes) => {
                    const text = codes[0]?.rawValue;
                    if (text && text !== lastScan.current) {
                      lastScan.current = text;
                      void check(text);
                    }
                  }}
                  onError={() => setCameraError("We couldn't start the scanner. Allow camera access, or use Enter code.")}
                  constraints={{ facingMode: "environment" }}
                  components={{ finder: false, torch: true }}
                  styles={{ container: { width: "100%", height: "100%" } }}
                />
                {/* viewfinder corners */}
                <div aria-hidden className="pointer-events-none absolute inset-6">
                  <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-[3px] border-t-[3px] border-accent-500" />
                  <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-[3px] border-t-[3px] border-accent-500" />
                  <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-[3px] border-l-[3px] border-accent-500" />
                  <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-[3px] border-r-[3px] border-accent-500" />
                </div>
              </div>
              {cameraError && <p role="alert" className="mt-3 text-center text-sm text-danger-600">{cameraError}</p>}
            </Tabs.Panel>

            <Tabs.Panel value="code" className="pt-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void check(code);
                }}
                className="space-y-3"
              >
                <label className="block text-sm font-semibold" htmlFor="code">
                  Code or link from the product
                </label>
                <input
                  id="code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="0x…"
                  autoComplete="off"
                  spellCheck={false}
                  className="block h-12 w-full rounded-full border border-line bg-white px-5 font-mono text-sm outline-none transition-colors placeholder:text-ink-600/50 focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500"
                />
                <Button type="submit" variant="accent" className="w-full" disabled={!code.trim()}>
                  Check this product
                </Button>
              </form>
            </Tabs.Panel>
          </Tabs.Root>

          {hint && <p role="alert" className="mt-4 text-center text-sm text-danger-600">{hint}</p>}
        </>
      )}
    </div>
  );
}

export default function ScanPage() {
  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate flex min-h-svh items-center justify-center px-4 pt-28 pb-16">
        <FlowBackground />
        <div className="relative z-10 w-full">
          <Suspense>
            <ScanFlow />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
