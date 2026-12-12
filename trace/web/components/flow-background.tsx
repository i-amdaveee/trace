/** Calm, slowly drifting colour with silk-like wave lines. Pure CSS/SVG, honours reduced motion. */
function wavePath(amp: number, y = 100) {
  let d = `M0 ${y} Q 150 ${y - amp} 300 ${y}`;
  for (let i = 0; i < 9; i++) d += ` T ${600 + i * 300} ${y}`;
  return d;
}

const LINES = Array.from({ length: 16 }, (_, i) => ({
  amp: 70 + (i % 5) * 18,
  y: 70 + i * 4.5,
  dur: 46 + (i % 7) * 9,
  delay: -(i * 7),
  op: 0.18 + (i % 4) * 0.08,
  color: i % 5 === 0 ? "#f2a900" : i % 3 === 0 ? "#ffffff" : "#1f7a5c",
}));

export function FlowBackground({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--flow-from)] via-[var(--flow-via)] to-[var(--flow-to)]" />

      <div className="flow-a absolute -left-[10%] top-[5%] h-[65%] w-[60%] rounded-full bg-btn-hover/40 blur-[100px] dark:opacity-60" />
      <div className="flow-b absolute -right-[12%] top-[15%] h-[60%] w-[55%] rounded-full bg-accent-500/35 blur-[110px] dark:opacity-40" />
      <div className="flow-a absolute bottom-[-12%] left-[20%] h-[50%] w-[55%] rounded-full bg-[#7fb89f]/45 blur-[100px] dark:opacity-30" />

      <div className="flow-streak absolute left-[6%] top-[40%] h-24 w-[75%] rounded-full bg-gradient-to-r from-transparent via-accent-500/70 to-transparent blur-2xl dark:opacity-50" />
      <div className="flow-streak absolute left-[28%] top-[50%] h-16 w-[60%] rounded-full bg-gradient-to-r from-transparent via-btn-hover/60 to-transparent blur-2xl dark:opacity-50 [animation-delay:-6s]" />

      {/* silk lines */}
      <div className="absolute inset-x-0 bottom-[4%] h-[46%] opacity-80 [mask-image:linear-gradient(to_bottom,transparent,black_40%,black_85%,transparent)]">
        {LINES.map((l, i) => (
          <svg
            key={i}
            className="silk absolute left-0 top-0 h-full w-[300vw]"
            viewBox="0 0 3000 200"
            preserveAspectRatio="none"
            style={{ animationDuration: `${l.dur}s`, animationDelay: `${l.delay}s`, top: `${i * 2.2}%` }}
          >
            <path d={wavePath(l.amp, l.y)} fill="none" stroke={l.color} strokeOpacity={l.op + 0.05} strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
          </svg>
        ))}
      </div>
    </div>
  );
}
