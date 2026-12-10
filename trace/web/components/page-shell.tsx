import type { ReactNode } from "react";
import { FlowBackground } from "@/components/flow-background";

/** Full-width calm backdrop for focused pages (scan, register, sign-in…). Content sits in a rounded card. */
export function PageShell({ children, width = "max-w-md" }: { children: ReactNode; width?: string }) {
  return (
    <div className="relative left-1/2 -mt-28 w-screen -translate-x-1/2">
      <section className="relative isolate flex min-h-svh items-start justify-center px-4 pt-32 pb-16 sm:items-center sm:pt-28">
        <FlowBackground />
        <div className={`relative z-10 w-full ${width}`}>{children}</div>
      </section>
    </div>
  );
}

export function GlassCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[2rem] bg-white/90 p-6 shadow-[0_30px_80px_-30px_rgba(15,61,46,0.35)] backdrop-blur sm:p-8 ${className}`}>
      {children}
    </div>
  );
}
