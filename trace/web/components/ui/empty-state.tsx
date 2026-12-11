import { Package, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./button";

export function EmptyState({ icon: Icon = Package, title, description, buttonText, onAction, children }: {
  icon?: LucideIcon;
  title: string;
  description: string;
  buttonText?: string;
  onAction?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="relative mb-6 grid h-24 w-24 place-items-center" aria-hidden>
        <span className="absolute inset-0 rounded-full bg-brand-100 motion-safe:animate-ping [animation-duration:3s]" />
        <span className="absolute inset-3 rounded-full bg-gradient-to-br from-brand-100 to-accent-100" />
        <span className="relative grid h-14 w-14 place-items-center rounded-full bg-white shadow-sm ring-1 ring-line">
          <Icon className="h-6 w-6 text-brand-700" />
        </span>
      </div>
      <h2 className="font-display text-3xl tracking-tight">{title}</h2>
      <p className="mt-2 max-w-xs text-ink-600">{description}</p>
      {buttonText && (
        <Button variant="primary" className="mt-6" onClick={onAction}>
          {buttonText}
        </Button>
      )}
      {children}
    </div>
  );
}
