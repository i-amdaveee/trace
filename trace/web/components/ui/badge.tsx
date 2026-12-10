import { Check, AlertCircle, Clock, Flag, Search } from "lucide-react";

type BadgeVariant = "active" | "recalled" | "reported" | "expired" | "demo";

const badgeData: Record<BadgeVariant, {
  bg: string;
  color: string;
  icon: React.ReactType;
}> = {
  active: { bg: "success-100", color: "success-600", icon: Check },
  recalled: { bg: "danger-100", color: "danger-600", icon: AlertCircle },
  reported: { bg: "warning-100", color: "warning-700", icon: Flag },
  expired: { bg: "neutral-100", color: "neutral-600", icon: Clock },
  demo: { bg: "accent-500", color: "ink-900", icon: Search },
};

export function Badge({ variant = "active", children }: { variant?: BadgeVariant; children: ReactNode }) {
  const { bg, color, icon } = badgeData[variant];
  return (
    <span
      className={`inline-flex items-center rounded-full h-6 px-3 text-[12px] font-semibold
        ${color === "ink-900" ? "text-ink-900" : `text-${color}`}
        bg-${bg}`}
    >
      <icon className="w-4 h-4" />
      {children}
    </span>
  );
}