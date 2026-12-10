"use client";

import { useState } from "react";
import { useLogin, usePrivy } from "@privy-io/react-auth";
import { Button } from "./button";
import { STRINGS } from "@/lib/strings";

type Status = "idle" | "pending" | "success" | "error";

export function SignInButton() {
  const { ready, authenticated } = usePrivy();
  const [status, setStatus] = useState<Status>("idle");
  const { login } = useLogin({
    onComplete: () => setStatus("success"),
    onError: () => setStatus("error"),
  });

  const message =
    status === "pending"
      ? STRINGS.signInPending
      : status === "success" || authenticated
        ? STRINGS.signInSuccess
        : status === "error"
          ? STRINGS.signInError
          : "";

  return (
    <div>
      <Button
        type="button"
        loading={status === "pending"}
        disabled={!ready || authenticated || status === "pending"}
        onClick={() => {
          setStatus("pending");
          login({ loginMethods: ["email", "sms"] });
        }}
      >
        {STRINGS.signInButton}
      </Button>
      <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
