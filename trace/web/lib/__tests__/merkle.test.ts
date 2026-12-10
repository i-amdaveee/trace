import test from "node:test";
import assert from "node:assert/strict";
import { generateUnitCodes } from "../units";
import { buildBatchTree } from "../units";
import { leafOf, proofAt, verifyProof } from "../merkle";
import { computeBatchId } from "../chain";
import { hashMetadata } from "../metadata";

test("every unit's proof verifies against the root, for many batch sizes", () => {
  for (const n of [1, 2, 3, 4, 5, 7, 8, 9, 31, 64, 120, 200]) {
    const codes = generateUnitCodes(n);
    const { leaves, root } = buildBatchTree(codes);
    codes.forEach((c, i) => {
      assert.ok(verifyProof(proofAt(leaves, i), root, leafOf(c)), `n=${n} i=${i}`);
    });
  }
});

test("a wrong code or a tampered proof does not verify", () => {
  const codes = generateUnitCodes(10);
  const { leaves, root } = buildBatchTree(codes);
  const other = generateUnitCodes(1)[0];
  assert.equal(verifyProof(proofAt(leaves, 3), root, leafOf(other)), false);
  const proof = proofAt(leaves, 3);
  proof[0] = proof[0].replace(/.$/, proof[0].endsWith("0") ? "1" : "0") as `0x${string}`;
  assert.equal(verifyProof(proof, root, leafOf(codes[3])), false);
});

test("unit codes are unique and 32 bytes", () => {
  const codes = generateUnitCodes(200);
  assert.equal(new Set(codes).size, 200);
  assert.ok(codes.every((c) => /^0x[0-9a-f]{64}$/.test(c)));
});

test("rejects bad unit counts", () => {
  assert.throws(() => generateUnitCodes(0));
  assert.throws(() => generateUnitCodes(201));
  assert.throws(() => generateUnitCodes(1.5));
});

test("metadata hash is stable and sensitive to changes", () => {
  const m = { productName: "Honey", category: "Food", description: "", producerName: "Mara" };
  assert.equal(hashMetadata(m), hashMetadata({ ...m, productName: "  Honey " }));
  assert.notEqual(hashMetadata(m), hashMetadata({ ...m, producerName: "Mara2" }));
});

test("batch id is deterministic per registrant and salt", () => {
  const a = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F" as const;
  const s = ("0x" + "11".repeat(32)) as `0x${string}`;
  assert.equal(computeBatchId(a, s), computeBatchId(a, s));
  assert.notEqual(computeBatchId(a, s), computeBatchId(a, ("0x" + "22".repeat(32)) as `0x${string}`));
});
