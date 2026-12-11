"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Loader2, Mail } from "lucide-react";
import { GlassCard, PageShell } from "@/components/page-shell";
import { Logo } from "@/components/app-header";
import { Button } from "@/components/ui";
import { getMyProfile } from "@/lib/profile";
import { useAuth } from "@/lib/use-auth";

function SignIn() {
  const { ready, authenticated, login } = useAuth();
  const router = useRouter();
  const { getAccessToken } = usePrivy();
  const next = useSearchParams()?.get("next");
  // only follow in-app paths
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/my-batches";

  useEffect(() => {
    if (!ready || !authenticated) return;
    // First time here? Set up a profile before anything else.
    getAccessToken()
      .then(getMyProfile)
      .then((p) => router.replace(p ? dest : `/profile?next=${encodeURIComponent(dest)}`))
      .catch(() => router.replace(dest));
  }, [ready, authenticated, router, dest, getAccessToken]);

  return (
    <GlassCard className="text-center">
      <Logo className="mx-auto mb-4 h-12 w-12" />
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Welcome to <em className="text-brand-700">trace</em></h1>
      <p className="mx-auto mt-3 max-w-xs text-ink-600">Sign in with your email or phone number. No password, and you don&apos;t need to know anything about wallets.</p>
      <Button className="mt-6 w-full" disabled={!ready || authenticated} onClick={() => login()} icon={!ready ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}>
        {authenticated ? "Signing you in…" : "Continue with email or phone"}
      </Button>
      <p className="mt-4 text-xs text-ink-600">Scanning a product never needs an account.</p>
    </GlassCard>
  );
}

export default function SignInPage() {
  return (
    <PageShell>
      <Suspense>
        <SignIn />
      </Suspense>
    </PageShell>
  );
}
