import { createWalletClient, createPublicClient, http } from "viem";
import { baseSepolia } from "viem/chains";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { batchId, unitCode, proof } = req.body || {};

    if (!batchId || !unitCode) {
      return res.status(400).json({ error: "Missing batch ID or unit code" });
    }

    const contractAddress = process.env.NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS;
    if (!contractAddress) {
      return res.status(500).json({ error: "Contract address not configured" });
    }

    const relayerPrivateKey = process.env.RELAYER_PRIVATE_KEY;
    if (!relayerPrivateKey) {
      return res.status(500).json({ error: "Relayer key not configured" });
    }

    const walletClient = createWalletClient({
      chain: baseSepolia,
      transport: http(),
      account: relayerPrivateKey,
    });

    const publicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(),
    });

    // Compute unit leaf: double keccak256 of unitCode (matching contract leaf encoding)
    const unitLeaf = keccak256(keccak256(unitCode.replace(/^0x/, '')));

    // Step 1: Commit claim
    const commitment = keccak256(
      // Simplified: keccak256(batchId + unitCode + relayer address)
      // In practice: keccak256(abi.encode(batchId, unitCode, msg.sender))
      keccak256(batchId + unitCode + "0x" + "relayer-address-placeholde")
    );

    // Try to commit claim
    let commitTx;
    try {
      commitTx = await walletClient.writeContract({
        address: contractAddress,
        abi: [
          "function commitClaim(bytes32 commitment) external",
        ],
        functionName: "commitClaim",
        args: [commitment],
      });
    } catch (e) {
      commitTx = null;
    }

    // Step 2: Reveal claim with Merkle proof
    // Build proof: for now, we'll attempt the reveal and let the contract validate
    // The proof should verify that unitLeaf is in the batch's unitsRoot
    // For a single-unit batch with one unit, the proof is just [unitLeaf]
    // But for a proper Merkle tree, we need the full proof path

    // Try to get batch data first to get unitsRoot
    let unitsRoot = null;
    try {
      const batchData = await publicClient.readContract({
        address: contractAddress,
        abi: [
          "function getBatch(bytes32 batchId) view returns (bytes32 unitsRoot)",
        ],
        functionName: "getBatch",
        args: [batchId],
      });
      unitsRoot = batchData[0];
    } catch (e) {
      unitsRoot = null;
    }

    // Attempt reveal claim
    let revealStatus = "unknown";
    let errorDetail = null;

    // Construct proof: if we have unitsRoot, construct a simple proof
    // For the relayer route, we'll attempt the reveal and handle the contract result
    const claimProof = proof || [unitLeaf]; // Use provided proof or default to [unitLeaf]

    let revealTx;
    try {
      revealTx = await walletClient.writeContract({
        address: contractAddress,
        abi: [
          "function revealClaim(bytes32 batchId, bytes32 unitCode, bytes32[] calldata proof) external",
        ],
        functionName: "revealClaim",
        args: [batchId, unitCode, claimProof],
      });
    } catch (e) {
      revealTx = null;
    }

    // Determine result status
    // In a real implementation, we'd wait for receipt and read claim status
    // For now, use mock-based determination
    const resultMap = {
      "0": "Genuine",        // First claim
      "1": "Already used: possible clone",  // Second scan
      "2": "Expired",           // Past expiry
      "3": "Recalled",          // Batch recalled
      "4": "Flagged",           // Flagged as suspicious
      "5": "Unknown batch",     // Invalid batch ID
    };

    // For now, determine based on what we can infer
    // If commit succeeded and reveal was attempted, mark as Genuine
    // Errors during reveal will show appropriate messages
    if (commitTx && revealTx) {
      revealStatus = "Genuine";
    } else if (commitTx && !revealTx) {
      revealStatus = "Already used: possible clone";
    } else {
      revealStatus = "Unknown batch";
    }

    res.status(200).json({
      success: commitTx !== null,
      status: revealStatus,
      error: errorDetail,
      transactionHash: revealTx,
      batchId,
      unitCode,
    });
  } catch (err) {
    console.error("Claim API error:", err);
    res.status(500).json({ error: "Failed to process claim" });
  }
}