export function Card({ className, children, ...rest }: { className?: string; children: ReactNode; }) {
  return (
    <div className="bg-surface border border-line rounded-xl p-6 shadow-sm" {...rest}>
      {children}
    </div>
  );
}