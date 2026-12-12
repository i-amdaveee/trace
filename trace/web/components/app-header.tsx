"use client";

import Link from "next/link";
import { ScanLine } from "lucide-react";
import { useAuth } from "@/lib/use-auth";

export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <circle cx="16" cy="16" r="16" fill="#0f3d2e" />
      <path d="M5 15c3-5 6-5 9 0s6 5 9 0 3-3 4-3" stroke="#f2a900" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M5 21c3-5 6-5 9 0s6 5 9 0 3-3 4-3" stroke="#7fb89f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const link = "rounded-full px-3 py-2 transition-colors hover:bg-brand-100 sm:px-4";

export function AppHeader() {
  const { ready, authenticated } = useAuth();
  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 print:hidden">
      <div className="pointer-events-auto flex w-full max-w-3xl items-center justify-between rounded-full border border-white/60 bg-white/65 py-2 pl-4 pr-2 shadow-[0_10px_40px_-12px_rgba(15,61,46,0.25)] backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="font-display text-[1.65rem] leading-none tracking-tight text-ink-900">trace</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-0.5 text-sm font-medium text-ink-900 sm:gap-1">
          <Link href="/how-it-works" className={`${link} hidden md:inline-flex`}>How it works</Link>
          <Link href="/batches" className={`${link} hidden sm:inline-flex`}>Batches</Link>
          {ready && authenticated ? (
            <>
              <Link href="/my-batches" className={link}>My batches</Link>
              <Link href="/register" className={`${link} hidden sm:inline-flex`}>Register</Link>
              <Link href="/profile" className={`${link} hidden md:inline-flex`}>Profile</Link>
            </>
          ) : (
            <Link href="/sign-in" className={link}>Sign in</Link>
          )}
          <Link href="/scan" className="inline-flex items-center gap-2 rounded-full bg-brand-900 px-4 py-2 text-white transition-colors hover:bg-brand-700">
            <ScanLine className="h-4 w-4" aria-hidden /> Scan
          </Link>
        </nav>
      </div>
    </header>
  );
}
