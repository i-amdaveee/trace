import type { BatchRow, TransferRow } from "@/lib/batches";

/** Development-only sample data so screens can be reviewed without a wallet or database rows. */
export const DEV = process.env.NODE_ENV !== "production";

export const demoBatch: BatchRow = {
  batchId: "0x" + "ab12".repeat(16),
  productName: "Highland Honey, 500g",
  category: "Food & Drink",
  description: "Raw wildflower honey from a single apiary. Harvested in late summer.",
  producerName: "Mara Apiaries",
  registrant: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  currentHolder: "0x9a3F0B1c5d7E2f48a6B3c1D0e9F8a7b6C5d4E3f2",
  numUnits: 120,
  expiry: Math.floor(Date.now() / 1000) + 86400 * 300,
  status: "active",
  createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
  flagCount: 0,
};

export const demoTransfers: TransferRow[] = [
  { id: 1, from: demoBatch.registrant, to: "0x4b2E8f1A9c3D5e7F0a1B2c3D4e5F6a7B8c9D0e1F", status: "proposed", txHash: "0x" + "1".repeat(64), createdAt: new Date(Date.now() - 86400000 * 8).toISOString() },
  { id: 2, from: demoBatch.registrant, to: "0x4b2E8f1A9c3D5e7F0a1B2c3D4e5F6a7B8c9D0e1F", status: "accepted", txHash: "0x" + "2".repeat(64), createdAt: new Date(Date.now() - 86400000 * 7).toISOString() },
  { id: 3, from: "0x4b2E8f1A9c3D5e7F0a1B2c3D4e5F6a7B8c9D0e1F", to: demoBatch.currentHolder, status: "proposed", txHash: "0x" + "3".repeat(64), createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
  { id: 4, from: "0x4b2E8f1A9c3D5e7F0a1B2c3D4e5F6a7B8c9D0e1F", to: demoBatch.currentHolder, status: "accepted", txHash: "0x" + "4".repeat(64), createdAt: new Date(Date.now() - 86400000 * 1).toISOString() },
];
