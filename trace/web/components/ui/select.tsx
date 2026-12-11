"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select } from "@animate-ui/react/primitives/base-ui/select";

/** A styled, animated dropdown (Animate UI + Base UI). Replaces the browser's plain <select>. */
export function SelectField({ label, value, onChange, options, placeholder = "Choose one", error }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <Select.Root value={value || null} onValueChange={(v) => onChange((v as string | null) ?? "")}>
        <Select.Label className="block text-[14px] font-semibold text-ink-900">{label}</Select.Label>
        <Select.Trigger
          className={`mt-2 flex h-12 w-full items-center justify-between rounded-xl border bg-surface px-3 text-left outline-none transition-colors focus-visible:border-brand-700 focus-visible:ring-[3px] focus-visible:ring-accent-500 data-[popup-open]:border-brand-700 ${error ? "border-danger-600" : "border-line"}`}
        >
          <Select.Value placeholder={<span className="text-ink-600/60">{placeholder}</span>}>{(v: string | null) => v ?? <span className="text-ink-600/60">{placeholder}</span>}</Select.Value>
          <Select.Icon className="text-ink-600 transition-transform duration-200 data-[popup-open]:rotate-180">
            <ChevronDown className="h-4 w-4" aria-hidden />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner sideOffset={8} align="start" alignItemWithTrigger={false} className="z-[60]">
            <Select.Popup className="w-[var(--anchor-width)] min-w-48 origin-top overflow-hidden rounded-2xl border border-white/70 bg-white/95 p-1.5 shadow-[0_20px_50px_-12px_rgba(15,61,46,0.3)] outline-none backdrop-blur-xl">
              <Select.List className="max-h-72 overflow-y-auto">
                {options.map((o) => (
                  <Select.Item
                    key={o}
                    value={o}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[15px] text-ink-900 outline-none data-[highlighted]:bg-brand-100 data-[selected]:font-semibold"
                  >
                    <Select.ItemText>{o}</Select.ItemText>
                    <Select.ItemIndicator>
                      <Check className="h-4 w-4 text-brand-700" aria-hidden />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {error && <p className="text-[14px] text-danger-600">{error}</p>}
    </div>
  );
}
