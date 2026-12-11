import { test } from "node:test";
import assert from "node:assert/strict";
import { isFreeHost, verifyHost } from "../verify-rules";

test("flags free hosting domains, including subdomains", () => {
  for (const h of ["foo.github.io", "my-shop.netlify.app", "x.y.vercel.app", "github.io", "someone.blogspot.com"]) assert.ok(isFreeHost(h), h);
});
test("allows ordinary company domains", () => {
  for (const h of ["kilima-roasters.co.ke", "example.com", "notgithub.io", "myvercel.app.example.com"]) assert.equal(isFreeHost(h), false, h);
});
test("extracts the host without www", () => {
  assert.equal(verifyHost("https://www.Example.com/path"), "example.com");
  assert.equal(verifyHost("nonsense"), null);
});
