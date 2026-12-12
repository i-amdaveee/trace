import type { PrivyClientConfig } from "@privy-io/react-auth";
import { baseSepolia } from "viem/chains";

export const privyConfig: PrivyClientConfig = {
  loginMethods: ["email", "sms"],
  // Without these the embedded wallet defaults to Ethereum mainnet, where the test ETH is not.
  defaultChain: baseSepolia,
  supportedChains: [baseSepolia],
  embeddedWallets: {
    ethereum: {
      createOnLogin: "users-without-wallets",
    },
  },
  appearance: {
    theme: "light",
    accentColor: "#0f3d2e",
    logo: "/logo.svg",
    landingHeader: "Welcome to Trace",
    loginMessage: "Sign in with your email or phone. No wallet needed.",
  },
};
