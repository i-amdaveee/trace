import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeWebsite, validateProfile } from "../profile";

const ok = { username: "kilima-roasters", email: "a@b.co", company: "", website: "", contact: "" };

test("accepts a valid profile with only the required fields", () => assert.deepEqual(validateProfile(ok), {}));
test("rejects bad usernames", () => {
  for (const u of ["ab", "-abc", "abc-", "Has Space", "admin", "x".repeat(21)]) assert.ok(validateProfile({ ...ok, username: u }).username, u);
});
test("requires a valid email", () => assert.ok(validateProfile({ ...ok, email: "nope" }).email));
test("normalises websites", () => {
  assert.equal(normalizeWebsite("example.com"), "https://example.com");
  assert.equal(normalizeWebsite(""), "");
  assert.equal(normalizeWebsite("not a site"), null);
});
