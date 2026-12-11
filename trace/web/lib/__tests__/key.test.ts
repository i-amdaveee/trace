import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePrivateKey } from "../key";

const hex = "ab".repeat(32);
test("accepts keys with or without 0x, spaces or quotes", () => {
  for (const v of [`0x${hex}`, hex, ` ${hex} `, `"0x${hex}"`, `'${hex}'`]) assert.equal(normalizePrivateKey(v), `0x${hex}`, v);
});
test("rejects junk", () => {
  for (const v of [undefined, "", "0x123", `0x${hex}zz`, "g".repeat(64)]) assert.equal(normalizePrivateKey(v), null, String(v));
});
