"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "trace-theme";

/** Runs before the page paints (see layout.tsx), so the right theme shows from the first frame. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${KEY}');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}})()`;

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}
const snapshot = () => document.documentElement.classList.contains("dark");

export function useDark() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

export function setTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    /* private mode: the choice just won't be remembered */
  }
}

/** Follows the device setting until the person picks a theme themselves. */
function useFollowSystem() {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => {
      try {
        if (localStorage.getItem(KEY)) return;
      } catch {
        return;
      }
      document.documentElement.classList.toggle("dark", mq.matches);
    };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
}

export function ThemeToggle({ variant = "icon" }: { variant?: "icon" | "row" }) {
  const dark = useDark();
  useFollowSystem();
  const Icon = dark ? Sun : Moon;
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  if (variant === "row") {
    return (
      <button type="button" onClick={() => setTheme(!dark)} className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-medium text-ink-900 transition-colors hover:bg-brand-100">
        <Icon className="h-5 w-5 text-brand-700" aria-hidden /> {dark ? "Light mode" : "Dark mode"}
      </button>
    );
  }
  return (
    <button type="button" aria-label={label} title={label} onClick={() => setTheme(!dark)} className="grid h-10 w-10 place-items-center rounded-full text-ink-900 transition-colors hover:bg-brand-100">
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}
