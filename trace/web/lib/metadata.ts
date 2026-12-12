import { keccak256, toBytes, type Hex } from "viem";
import { isAllowedPhoto } from "@/lib/photo";

export type BatchMetadata = {
  productName: string;
  category: string;
  description: string;
  producerName: string;
  photo?: string | null;
};

export const METADATA_LIMITS = { productName: 80, category: 40, description: 400, producerName: 80 } as const;

/** Stable JSON (fixed key order) so the same details always hash the same. */
export function canonicalMetadata(m: BatchMetadata): string {
  return JSON.stringify({
    productName: m.productName.trim(),
    category: m.category.trim(),
    description: m.description.trim(),
    producerName: m.producerName.trim(),
    photo: m.photo ?? null,
  });
}

export function hashMetadata(m: BatchMetadata): Hex {
  return keccak256(toBytes(canonicalMetadata(m)));
}

export function validateMetadata(m: Partial<BatchMetadata>): string | null {
  if (!m.productName?.trim()) return "Add a product name.";
  if (!m.category?.trim()) return "Choose a category.";
  if (!m.producerName?.trim()) return "Add the producer's name.";
  if (m.photo && !isAllowedPhoto(m.photo, process.env.NEXT_PUBLIC_SUPABASE_URL)) return "That photo isn't valid. Please upload it again.";
  for (const k of Object.keys(METADATA_LIMITS) as (keyof typeof METADATA_LIMITS)[]) {
    if ((m[k] ?? "").length > METADATA_LIMITS[k]) return `${k} is too long (max ${METADATA_LIMITS[k]}).`;
  }
  return null;
}
