"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Info, LayoutDashboard, LayoutGrid, LogIn, Menu, Package, PlusSquare, ScanLine, User, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/use-auth";

export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <circle cx="16" cy="16" r="16" style={{ fill: "var(--color-btn)" }} />
      <path d="M5 15c3-5 6-5 9 0s6 5 9 0 3-3 4-3" stroke="#f2a900" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M5 21c3-5 6-5 9 0s6 5 9 0 3-3 4-3" stroke="#7fb89f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

const link = "rounded-full px-4 py-2 transition-colors hover:bg-brand-100";

export function AppHeader() {
  const { ready, authenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const signedIn = ready && authenticated;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const items = [
    { href: "/how-it-works", label: "How it works", Icon: Info },
    { href: "/batches", label: "Batches", Icon: LayoutGrid },
    ...(signedIn
      ? [
          { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
          { href: "/my-batches", label: "My batches", Icon: Package },
          { href: "/register", label: "Register", Icon: PlusSquare },
          { href: "/profile", label: "Profile", Icon: User },
        ]
      : [{ href: "/sign-in", label: "Sign in", Icon: LogIn }]),
  ];

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 print:hidden">
      {open && <button type="button" aria-label="Close menu" className="pointer-events-auto fixed inset-0 -z-10 cursor-default bg-transparent md:hidden" onClick={() => setOpen(false)} />}
      <div className="relative w-full max-w-4xl">
        <div className="pointer-events-auto flex items-center justify-between rounded-full border border-white/60 bg-white/65 py-2 pl-4 pr-2 shadow-[0_10px_40px_-12px_rgba(15,61,46,0.25)] backdrop-blur-xl">
          <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
            <Logo />
            <span className="font-display text-[1.65rem] leading-none tracking-tight text-ink-900">trace</span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-1 text-sm font-medium text-ink-900">
            <div className="hidden items-center gap-1 md:flex">
              {items.map(({ href, label }) => <Link key={href} href={href} className={link}>{label}</Link>)}
              <ThemeToggle />
            </div>
            <Link href="/scan" className="inline-flex items-center gap-2 rounded-full bg-btn px-4 py-2 text-on-dark transition-colors hover:bg-btn-hover" onClick={() => setOpen(false)}>
              <ScanLine className="h-4 w-4" aria-hidden /> Scan
            </Link>
            <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)} className="grid h-10 w-10 place-items-center rounded-full text-ink-900 transition-colors hover:bg-brand-100 md:hidden">
              {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            </button>
          </nav>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto absolute inset-x-0 top-full mt-2 origin-top rounded-[2rem] border border-white/70 bg-white/90 p-2 shadow-[0_20px_50px_-12px_rgba(15,61,46,0.3)] backdrop-blur-xl md:hidden"
            >
              <ul>
                {items.map(({ href, label, Icon }, i) => (
                  <motion.li key={href} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i + 0.05 }}>
                    <Link href={href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-base font-medium text-ink-900 transition-colors hover:bg-brand-100">
                      <Icon className="h-5 w-5 text-brand-700" aria-hidden /> {label}
                    </Link>
                  </motion.li>
                ))}
                <li><ThemeToggle variant="row" /></li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
