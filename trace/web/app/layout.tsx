import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });
import { AppHeader } from "@/components/app-header";
import { THEME_INIT_SCRIPT } from "@/components/theme-toggle";
import { EnvNotice } from "@/components/env-notice";
import { Providers } from "@/components/providers";
import { missingEnvNames } from "@/lib/env";
import { STRINGS } from "@/lib/strings";
import { cn } from "@/lib/utils";


export const metadata: Metadata = {
  title: STRINGS.appName,
  description: STRINGS.landingPitch,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const missing = missingEnvNames();

  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", manrope.variable, instrument.variable)}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
        >
          {STRINGS.skipToContent}
        </a>
        <EnvNotice names={missing} />
        <Providers privyReady={!missing.includes("NEXT_PUBLIC_PRIVY_APP_ID")}>
          <AppHeader />
          <main id="main" className="mx-auto w-full max-w-3xl px-4 pt-28 pb-10">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}