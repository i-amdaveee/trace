"use client";

import { motion } from "motion/react";

/** A checkmark that draws itself. */
export function CheckDraw({ className = "h-7 w-7", delay = 0.15 }: { className?: string; delay?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay, ease: "easeOut" }} />
    </svg>
  );
}
