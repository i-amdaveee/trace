import { STRINGS } from "@/lib/strings";

type EnvNoticeProps = {
  names: string[];
};

export function EnvNotice({ names }: EnvNoticeProps) {
  if (names.length === 0) return null;

  return (
    <aside
      role="status"
      className="mx-auto mt-4 max-w-3xl rounded-lg border border-warning bg-surface p-4 text-sm"
    >
      <h2 className="font-semibold">{STRINGS.setupTitle}</h2>
      <p className="mt-1 text-muted-foreground">{STRINGS.setupBody}</p>
      <ul className="mt-2 list-disc pl-5">
        {names.map((name) => (
          <li key={name}>
            <code>{name}</code>
          </li>
        ))}
      </ul>
    </aside>
  );
}
