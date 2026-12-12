import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedPhoto, sniffImage } from "../photo";

const SB = "https://abc.supabase.co";
test("only our own bucket is allowed", () => {
  assert.ok(isAllowedPhoto(`${SB}/storage/v1/object/public/batch-photos/u/1.jpg`, SB));
  for (const u of ["http://abc.supabase.co/storage/v1/object/public/batch-photos/a.jpg", "https://evil.com/storage/v1/object/public/batch-photos/a.jpg", `${SB}/storage/v1/object/public/other/a.jpg`, "not a url", `${SB}/storage/v1/object/public/batch-photos/${"a".repeat(300)}`]) assert.equal(isAllowedPhoto(u, SB), false, u);
  assert.equal(isAllowedPhoto(`${SB}/storage/v1/object/public/batch-photos/a.jpg`, undefined), false);
});
test("recognises jpeg and webp by content", () => {
  assert.equal(sniffImage(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])), "jpeg");
  assert.equal(sniffImage(Uint8Array.from([...Buffer.from("RIFF"), 1, 2, 3, 4, ...Buffer.from("WEBPVP8 ")])), "webp");
  assert.equal(sniffImage(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 0])), null); // png: not accepted
  assert.equal(sniffImage(Buffer.from("<svg onload=alert(1)>")), null);
});
