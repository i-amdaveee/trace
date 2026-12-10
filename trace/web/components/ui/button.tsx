import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "accent" | "secondary" | "danger" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-brand-900 text-white hover:bg-brand-700",
  accent: "bg-accent-500 text-ink-900 hover:brightness-95",
  secondary: "bg-white text-brand-900 border border-line hover:bg-brand-100",
  danger: "bg-danger-600 text-white hover:brightness-90",
  ghost: "bg-transparent text-brand-700 hover:bg-brand-100",
};

export function buttonClass(variant: Variant = "primary", className?: string) {
  return cn(
    "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent-500 focus-visible:ring-offset-2 active:scale-[0.98]",
    styles[variant],
    className,
  );
}

export function Button({
  variant = "primary",
  loading = false,
  icon,
  children,
  className,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold",
        "transition-all duration-300 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent-500 focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]",
        styles[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : icon}
      {loading ? "Working..." : children}
    </button>
  );
}
