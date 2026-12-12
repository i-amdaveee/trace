import { test } from "node:test";
import assert from "node:assert/strict";
import { identityChanged, nameLockedUntil } from "../name-lock";

const DAY = 86_400_000;
const now = Date.parse("2026-12-15T00:00:00Z");

test("locked for 14 days after being set, then free", () => {
  assert.ok(nameLockedUntil(new Date(now - 13 * DAY).toISOString(), now));
  assert.equal(nameLockedUntil(new Date(now - 14 * DAY - 1000).toISOString(), now), null);
  assert.equal(nameLockedUntil(null, now), null);
  assert.equal(nameLockedUntil("nonsense", now), null);
});
test("only username and company count as a name change", () => {
  const prev = { username: "kilima", company: "Kilima Roasters" };
  assert.equal(identityChanged(prev, { username: "Kilima", company: "Kilima Roasters " }), false);
  assert.equal(identityChanged(prev, { username: "kilima2", company: "Kilima Roasters" }), true);
  assert.equal(identityChanged(prev, { username: "kilima", company: "" }), true);
  assert.equal(identityChanged(null, { username: "x" }), true);
});
