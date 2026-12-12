"use client";

import { useEffect } from "react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { AlertCircle } from "lucide-react";
import type { InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label: string;
  helper?: string;
  error?: string;
  textarea?: boolean;
  maxChars?: number;
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
};

const base =
  "block w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none transition-colors placeholder:text-ink-600/60 focus:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-ink-600";

export function Field({ label, helper, error, textarea = false, maxChars, value = "", onChange, className = "", ...rest }: Props) {
  const isError = !!error;
  const shake = useAnimationControls();
  useEffect(() => {
    if (error) void shake.start({ x: [0, -7, 7, -5, 5, -2, 0], transition: { duration: 0.45 } });
  }, [error, shake]);
  const border = isError ? "border-danger-600" : "";
  return (
    <motion.div animate={shake} className="space-y-2">
      <label className="text-[14px] font-semibold text-ink-900">
        {label}
        {textarea ? (
          <textarea
            className={`${base} mt-2 h-24 resize-none ${border} ${className}`}
            value={value}
            maxLength={maxChars}
            placeholder={rest.placeholder}
            onChange={(e) => onChange?.(e)}
          />
        ) : (
          <input
            {...rest}
            className={`${base} mt-2 h-12 ${border} ${className}`}
            value={value}
            maxLength={maxChars}
            onChange={(e) => onChange?.(e)}
          />
        )}
      </label>
      {maxChars !== undefined && (
        <p className="text-[12px] text-ink-600">{value.length}/{maxChars}</p>
      )}
      {helper && <p className="text-[14px] text-ink-600">{helper}</p>}
      <AnimatePresence initial={false}>
        {isError && (
          <motion.div key={error} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="flex items-start">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" aria-hidden />
            <span className="ml-3 text-[14px] text-danger-600">{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
