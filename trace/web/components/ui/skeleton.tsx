export function Skeleton({ className = "", size = "md" }: { className?: string; size?: "md" | "lg" }) {
  const sizeStyles = { md: "h-16 w-full", lg: "h-24 w-full" };
  return <div className={`animate-pulse rounded-xl bg-brand-100 ${sizeStyles[size]} ${className}`} aria-hidden="true" />;
}
