import { STRINGS } from "@/lib/strings";

type EnvNoticeProps = { names: string[] };

/** Dev-only chip: lists missing env vars without disturbing the layout. */
export function EnvNotice({ names }: EnvNoticeProps) {
  if (names.length === 0 || process.env.NODE_ENV === "production") return null;
  return (
    <details className="fixed bottom-4 right-4 z-[60] max-w-xs rounded-2xl border border-line bg-white/90 p-3 text-xs shadow-lg backdrop-blur">
      <summary className="cursor-pointer font-semibold">{STRINGS.setupTitle} ({names.length})</summary>
      <ul className="mt-2 list-disc pl-4">
        {names.map((n) => (
          <li key={n}><code>{n}</code></li>
        ))}
      </ul>
    </details>
  );
}
