import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryLimit } from "../memory-limit";

test("allows up to the limit, then blocks, then recovers after the window", () => {
  const t0 = 1_000_000;
  assert.equal(memoryLimit("k", 2, 1000, t0), true);
  assert.equal(memoryLimit("k", 2, 1000, t0 + 10), true);
  assert.equal(memoryLimit("k", 2, 1000, t0 + 20), false);
  assert.equal(memoryLimit("k", 2, 1000, t0 + 1500), true);
});
test("keys are independent", () => {
  assert.equal(memoryLimit("a", 1, 1000, 5), true);
  assert.equal(memoryLimit("b", 1, 1000, 5), true);
  assert.equal(memoryLimit("a", 1, 1000, 6), false);
});
