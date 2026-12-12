"use client";

import { useMemo, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider } from "@privy-io/wagmi";
import { privyConfig } from "@/lib/privy-config";
import { wagmiConfig } from "@/lib/wagmi-config";
import { STRINGS } from "@/lib/strings";

type ProvidersProps = {
  children: ReactNode;
  privyReady: boolean;
};

export function Providers({ children, privyReady }: ProvidersProps) {
  const [queryClient] = useState(() => new QueryClient());
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  // Privy's windows use the theme that was active when the page loaded (changing it live needs a reload).
  const [dark] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));
  const config = useMemo(() => ({ ...privyConfig, appearance: { ...privyConfig.appearance, theme: (dark ? "dark" : "light") as "dark" | "light" } }), [dark]);

  if (!privyReady || !appId) {
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-border bg-surface p-6">
        <h1 className="font-display text-2xl font-bold">{STRINGS.setupTitle}</h1>
        <p className="mt-2 text-muted-foreground">{STRINGS.setupBody}</p>
      </div>
    );
  }

  return (
    <PrivyProvider appId={appId} config={config}>
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={wagmiConfig}><MotionConfig reducedMotion="user">{children}</MotionConfig></WagmiProvider>
      </QueryClientProvider>
    </PrivyProvider>
  );
}
