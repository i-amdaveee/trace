import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const instrument = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument", display: "swap" });
import { AppHeader } from "@/components/app-header";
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
  const contractAddress = process.env.NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS;
  const explorerUrl = contractAddress
    ? `https://sepolia.basescan.org/address/${contractAddress}`
    : "https://sepolia.basescan.org";

  return (
    <html lang="en" className={cn("font-sans", manrope.variable, instrument.variable)}>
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
        <footer className="mx-auto max-w-3xl px-4 pb-10 text-sm text-muted-foreground">
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center">
              {STRINGS.advancedTitle}
            </summary>
            <div className="mt-2 space-y-1">
              <p>
                {STRINGS.networkLabel}: {STRINGS.networkValue}
              </p>
              <p>
                {STRINGS.contractLabel}: {contractAddress ?? STRINGS.contractMissing}
              </p>
              <a href={explorerUrl} target="_blank" rel="noreferrer" className="underline">
                {STRINGS.explorerLabel}
              </a>
            </div>
          </details>
        </footer>
      </body>
    </html>
  );
}