import { createPublicClient, encodeAbiParameters, http, keccak256, type Address, type Hex } from "viem";
import { baseSepolia } from "viem/chains";
import { batchRegistryAbi } from "@/lib/batch-registry-abi";

export const CHAIN = baseSepolia;
export const EXPLORER = "https://sepolia.basescan.org";

export function registryAddress(): Address | null {
  const a = process.env.NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS;
  return a && /^0x[0-9a-fA-F]{40}$/.test(a) ? (a as Address) : null;
}

export function getPublicClient() {
  return createPublicClient({ chain: CHAIN, transport: http(process.env.NEXT_PUBLIC_RPC_URL || undefined) });
}

/** Same derivation as BatchRegistry.computeBatchId. */
export function computeBatchId(registrant: Address, salt: Hex): Hex {
  return keccak256(encodeAbiParameters([{ type: "address" }, { type: "bytes32" }], [registrant, salt]));
}

/** Same derivation as the contract's claim commitment (sender is whoever sends the claim). */
export function computeCommitment(batchId: Hex, unitCode: Hex, sender: Address): Hex {
  return keccak256(
    encodeAbiParameters([{ type: "bytes32" }, { type: "bytes32" }, { type: "address" }], [batchId, unitCode, sender]),
  );
}

export const BatchStatus = { None: 0, Active: 1, Recalled: 2 } as const;
export { batchRegistryAbi };
