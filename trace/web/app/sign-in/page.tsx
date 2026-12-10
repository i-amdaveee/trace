"use client";

import { Button } from "@/components/ui";
import { usePrivy } from "@privy-io/react-auth";
import { STRINGS } from "@/lib/strings";

export default function SignInPage() {
  const { ready, authenticated, login } = usePrivy();

  return (
    <section className="min-h-screen bg-surface p-4 sm:p-6">
      <div className="max-w-xl mx-auto">
        <h1 className="font-display text-2xl font-bold mb-2">Sign in</h1>
        <p className="font-body text-ink-600">
          Use your email or phone number. No password or wallet needed.
        </p>

        <div className="mt-6">
          <Button variant="primary" disabled={!ready || authenticated} onClick={login}>
            Continue with email or phone
          </Button>
        </div>

        {!ready && (
          <p className="text-[14px] text-ink-600 mt-3">
            Opening sign in…
          </p>
        )}

        {ready && !authenticated && (
          <p className="text-[14px] text-ink-600 mt-3">
            Use your email or phone number to continue.
          </p>
        )}

        {authenticated && (
          <p className="mt-4 text-[14px] text-ink-600">
            You're signed in.
          </p>
        )}
      </div>
    </section>
  );
}