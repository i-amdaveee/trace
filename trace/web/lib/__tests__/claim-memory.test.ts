import { test } from "node:test";
import assert from "node:assert/strict";

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
};

test("remembers a first scan per batch and code, case-insensitively, without storing the code", async () => {
  const { recallClaim, rememberClaim } = await import("../claim-memory");
  assert.equal(recallClaim("0xAB", "0xCD"), null);
  rememberClaim("0xAB", "0xCD", 1700000000);
  assert.equal(recallClaim("0xab", "0xcd"), 1700000000);
  assert.equal(recallClaim("0xab", "0xce"), null);
  assert.ok([...store.keys()].every((k) => !k.includes("cd")));
});
