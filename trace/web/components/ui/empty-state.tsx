import { Package } from "lucide-react";

export function EmptyState({ icon = Package, title, description, buttonText }: {
  icon: React.ReactType;
  title: string;
  description: string;
  buttonText: string;
}) {
  return (
    <div className="center-text py-12">
      <icon className="h-12 w-12 text-ink-600 mb-4" />
      <h2 className="font-display text-xl font-bold mb-2">{title}</h2>
      <p className="font-body text-ink-600">{description}</p>
      <Button variant="primary" className="mt-4 w-full">{buttonText}</Button>
    </div>
  );
}