/** Calm, slowly drifting colour and waves. Pure CSS, no JS, honours reduced motion. */
export function FlowBackground({ className = "" }: { className?: string }) {
  const wave =
    "M0 80 C 150 20, 300 140, 450 80 S 750 20, 900 80 S 1200 140, 1350 80 S 1650 20, 1800 80 V 200 H 0 Z";
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-gradient-to-b from-[#eef3f0] via-[#dfe8e3] to-[#c9d6cf]" />

      {/* soft colour fields */}
      <div className="flow-a absolute -left-[10%] top-[8%] h-[60%] w-[60%] rounded-full bg-brand-700/35 blur-[90px]" />
      <div className="flow-b absolute -right-[12%] top-[20%] h-[55%] w-[55%] rounded-full bg-accent-500/30 blur-[100px]" />
      <div className="flow-a absolute bottom-[-10%] left-[25%] h-[45%] w-[50%] rounded-full bg-[#7fb89f]/40 blur-[90px]" />

      {/* motion-blur streaks */}
      <div className="flow-streak absolute left-[8%] top-[42%] h-24 w-[70%] rounded-full bg-gradient-to-r from-transparent via-accent-500/70 to-transparent blur-2xl" />
      <div className="flow-streak absolute left-[30%] top-[52%] h-16 w-[60%] rounded-full bg-gradient-to-r from-transparent via-brand-700/60 to-transparent blur-2xl [animation-delay:-6s]" />

      {/* waves along the bottom */}
      <svg className="absolute bottom-0 left-0 h-[34%] w-[200%] flow-wave-1" viewBox="0 0 1800 200" preserveAspectRatio="none">
        <path d={wave} fill="rgba(31,122,92,0.14)" />
      </svg>
      <svg className="absolute bottom-0 left-0 h-[26%] w-[200%] flow-wave-2" viewBox="0 0 1800 200" preserveAspectRatio="none">
        <path d={wave} fill="rgba(255,255,255,0.35)" />
      </svg>
    </div>
  );
}
