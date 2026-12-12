import type { BatchRow } from "@/lib/batches";

export type DerivedStatus = "recalled" | "expired" | "reported" | "active";

export function derivedStatus(b: Pick<BatchRow, "status" | "expiry" | "flagCount">): DerivedStatus {
  if (b.status === "recalled") return "recalled";
  if (b.expiry > 0 && b.expiry * 1000 < Date.now()) return "expired";
  if (b.flagCount > 0) return "reported";
  return "active";
}

/** Plain-language meaning of each label, for tooltips and the "How Trace works" page. */
export const STATUS_HELP: Record<DerivedStatus, string> = {
  active: "Registered by its maker and in good standing. Scanning a unit confirms it's genuine.",
  reported: "Shoppers have flagged a problem with this batch. Treat it with care.",
  recalled: "The maker has pulled this batch. Please don't use it.",
  expired: "Past its expiry date.",
};

export const STATUS_LABEL: Record<DerivedStatus, string> = { active: "Active", recalled: "Recalled", expired: "Expired", reported: "Reported" };

