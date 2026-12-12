"use client";

import { useState, type ReactNode } from "react";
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

  if (!privyReady || !appId) {
    return (
      <div className="mx-auto max-w-xl rounded-lg border border-border bg-surface p-6">
        <h1 className="font-display text-2xl font-bold">{STRINGS.setupTitle}</h1>
        <p className="mt-2 text-muted-foreground">{STRINGS.setupBody}</p>
      </div>
    );
  }

  return (
    <PrivyProvider appId={appId} config={privyConfig}>
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={wagmiConfig}><MotionConfig reducedMotion="user">{children}</MotionConfig></WagmiProvider>
      </QueryClientProvider>
    </PrivyProvider>
  );
}
