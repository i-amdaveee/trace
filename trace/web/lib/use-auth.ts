"use client";

import { usePrivy } from "@privy-io/react-auth";
import { useAccount } from "wagmi";

/** One place for "is the user signed in, and what is their wallet address?" */
export function useAuth() {
  const { ready, authenticated, login, logout } = usePrivy();
  const { address } = useAccount();
  return { ready, authenticated, login, logout, address };
}
