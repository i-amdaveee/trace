import { concat, keccak256, type Hex } from "viem";

/**
 * Merkle tree matching OpenZeppelin's MerkleProof.verify (sorted-pair hashing) and
 * BatchRegistry's leaf format: leaf = keccak256(keccak256(unitCode)).
 */

export function leafOf(unitCode: Hex): Hex {
  return keccak256(keccak256(unitCode));
}

function hashPair(a: Hex, b: Hex): Hex {
  // fixed-width lowercase hex, so string order equals numeric order
  return a.toLowerCase() < b.toLowerCase() ? keccak256(concat([a, b])) : keccak256(concat([b, a]));
}

/** Builds every layer of the tree. layers[0] are the leaves, the last layer is [root]. */
export function buildLayers(leaves: Hex[]): Hex[][] {
  if (leaves.length === 0) throw new Error("A batch needs at least one unit.");
  const layers: Hex[][] = [leaves.map((l) => l.toLowerCase() as Hex)];
  while (layers[layers.length - 1].length > 1) {
    const cur = layers[layers.length - 1];
    const next: Hex[] = [];
    for (let i = 0; i < cur.length; i += 2) {
      // an odd node with no sibling is carried up unchanged
      next.push(i + 1 < cur.length ? hashPair(cur[i], cur[i + 1]) : cur[i]);
    }
    layers.push(next);
  }
  return layers;
}

export function rootOf(leaves: Hex[]): Hex {
  const layers = buildLayers(leaves);
  return layers[layers.length - 1][0];
}

export function proofAt(leaves: Hex[], index: number): Hex[] {
  if (index < 0 || index >= leaves.length) throw new Error("Leaf index out of range.");
  const layers = buildLayers(leaves);
  const proof: Hex[] = [];
  let idx = index;
  for (let l = 0; l < layers.length - 1; l++) {
    const sibling = idx ^ 1;
    if (sibling < layers[l].length) proof.push(layers[l][sibling]);
    idx >>= 1;
  }
  return proof;
}

/** Same check the contract runs. Useful for tests and for catching a bad proof before sending. */
export function verifyProof(proof: Hex[], root: Hex, leaf: Hex): boolean {
  let computed = leaf.toLowerCase() as Hex;
  for (const p of proof) computed = hashPair(computed, p);
  return computed === root.toLowerCase();
}
