import { test } from "node:test";
import assert from "node:assert/strict";
import { ago, summarize } from "../dashboard";
import type { BatchRow } from "../batches";

const row = (o: Partial<BatchRow>): BatchRow => ({ batchId: "0xAA", productName: "p", category: "c", description: "", producerName: "x", registrant: "0x1", currentHolder: "0x1", numUnits: 10, expiry: 0, status: "active", createdAt: "2026-01-01", flagCount: 0, ...o });

test("totals units, scanned units and attention lists", () => {
  const s = summarize([row({ batchId: "0xAA", numUnits: 10 }), row({ batchId: "0xBB", numUnits: 20, flagCount: 2 }), row({ batchId: "0xCC", numUnits: 5, status: "recalled" })], { "0xaa": 4, "0xbb": 30 });
  assert.equal(s.batches, 3);
  assert.equal(s.units, 35);
  assert.equal(s.scanned, 24); // capped at each batch's unit count
  assert.equal(s.scannedPct, 69);
  assert.equal(s.reported.length, 1);
  assert.equal(s.recalled.length, 1);
});
test("empty dashboard is all zeros", () => assert.deepEqual({ ...summarize([], {}), reported: 0, recalled: 0 }, { batches: 0, units: 0, scanned: 0, scannedPct: 0, reported: 0, recalled: 0 }));
test("relative time", () => {
  const now = Date.parse("2026-12-16T12:00:00Z");
  assert.equal(ago("2026-12-16T11:59:30Z", now), "just now");
  assert.equal(ago("2026-12-16T11:30:00Z", now), "30 min ago");
  assert.equal(ago("2026-12-16T07:00:00Z", now), "5 h ago");
  assert.equal(ago("2026-12-13T12:00:00Z", now), "3 days ago");
});
