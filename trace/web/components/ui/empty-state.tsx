import { Package, type LucideIcon } from "lucide-react";
import { Button } from "./button";

export function EmptyState({ icon: Icon = Package, title, description, buttonText, onAction }: {
  icon?: LucideIcon;
  title: string;
  description: string;
  buttonText?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <Icon className="mb-4 h-12 w-12 text-ink-600" aria-hidden />
      <h2 className="mb-2 text-xl font-bold">{title}</h2>
      <p className="text-ink-600">{description}</p>
      {buttonText && (
        <Button variant="primary" className="mt-4" onClick={onAction}>
          {buttonText}
        </Button>
      )}
    </div>
  );
}
