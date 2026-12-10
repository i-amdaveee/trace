import Link from "next/link";
import { STRINGS } from "@/lib/strings";

export function AppHeader() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-display text-xl font-bold">
          {STRINGS.appName}
        </Link>
        <nav aria-label={STRINGS.navPrimary} className="flex gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center">
            {STRINGS.navHome}
          </Link>
          <Link href="/sign-in" className="inline-flex min-h-11 items-center">
            {STRINGS.navSignIn}
          </Link>
        </nav>
      </div>
    </header>
  );
}
