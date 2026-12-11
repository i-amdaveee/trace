import { test } from "node:test";
import assert from "node:assert/strict";
import { isPrivateIp } from "../ip";

test("blocks private, loopback and link-local addresses", () => {
  for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.1", "172.16.0.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "not-an-ip"]) assert.ok(isPrivateIp(ip), ip);
});
test("allows public addresses", () => {
  for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "2606:4700:4700::1111"]) assert.equal(isPrivateIp(ip), false, ip);
});
