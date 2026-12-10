import { brand100 } from "../tokens";

export function Skeleton({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const sizeStyles = {
    md: "h-16 w-full",
    lg: "h-24 w-full",
  };

  return (
    <div
      className={`bg-brand-100 animate-pulse rounded-xl ${sizeStyles[size]} ${className}`}
      aria-hidden="true"
    />
  );
}