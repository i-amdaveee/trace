import { Check, AlertCircle, Clock, Flag, Search, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type BadgeVariant = "active" | "recalled" | "reported" | "expired" | "demo" | "warning";

const badgeData: Record<BadgeVariant, { cls: string; Icon: LucideIcon }> = {
  active: { cls: "bg-success-100 text-success-600", Icon: Check },
  recalled: { cls: "bg-danger-100 text-danger-600", Icon: AlertCircle },
  reported: { cls: "bg-warning-100 text-warning-700", Icon: Flag },
  warning: { cls: "bg-warning-100 text-warning-700", Icon: Flag },
  expired: { cls: "bg-neutral-100 text-neutral-600", Icon: Clock },
  demo: { cls: "bg-accent-500 text-on-accent", Icon: Search },
};

export function Badge({ variant = "active", children }: { variant?: BadgeVariant; children: ReactNode }) {
  const { cls, Icon } = badgeData[variant];
  return (
    <span className={`inline-flex h-6 items-center gap-1 rounded-full px-3 text-[12px] font-semibold ${cls}`}>
      <Icon className="h-4 w-4" aria-hidden />
      {children}
    </span>
  );
}
