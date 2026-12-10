import type { HTMLAttributes, ReactNode } from "react";

export function Card({ className = "", children, ...rest }: { className?: string; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-6 shadow-sm ${className}`} {...rest}>
      {children}
    </div>
  );
}
