"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAccount, useClient } from "wagmi";
import { supabase } from "@/lib/supabase";
import { STRINGS } from "@/lib/strings";

interface BatchDetail {
  batchId: string;
  productName: string;
  category: string;
  description: string;
  producerName: string;
  registrant: string;
  currentHolder: string;
  metadataHash: string;
  expiry: number;
  status: "none" | "active" | "recalled";
  flagCount: number;
}

interface HolderEntry {
  holder: string;
  role: string;
  timestamp: string;
}

export default function BatchDetailPage() {
  const params = useParams<{ batchId: string }>();
  const batchId = params?.batchId ?? "";
  const { address } = useAccount();

  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [holders, setHolders] = useState<HolderEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!batchId) return;

    const loadBatch = async () => {
      try {
        const { data, error: supaError } = await supabase
          .from("batch_metadata")
          .select("*")
          .eq("batch_id", batchId)
          .single();

        if (supaError) throw supaError;

        setBatch({
          batchId,
          productName: data.product_name || "Unnamed Batch",
          category: data.category || "-",
          description: data.description || "",
          producerName: data.producer_name || address || "---",
          registrant: data.producer_name || address || "---",
          currentHolder: data.producer_name || address || "---",
          metadataHash: data.metadata_hash || "---",
          expiry: data.expiry || 0,
          status: data.expiry && data.expiry > Math.floor(Date.now() / 1000) ? "active" : "recalled",
          flagCount: data.flag_count || 0,
        });

        // Fetch holders timeline
        const { data: transferData, error: transferError } = await supabase
          .from("transfers")
          .select("*")
          .eq("batch_id", batchId)
          .order("created_at", { ascending: true });

        if (transferError) throw transferError;

        const holderEntries: HolderEntry[] = [];
        if (data.producer_name) {
          holderEntries.push({
            holder: data.producer_name,
            role: "registrant",
            timestamp: "Batch creation",
          });
        }
        if (address) {
          holderEntries.push({
            holder: address,
            role: "current_holder",
            timestamp: "Current holder",
          });
        }
        (transferData || []).forEach((t: any) => {
          holderEntries.push({
            holder: t.to?.toString() || t.from?.toString() || "---",
            role: "transferee",
            timestamp: t.created_at ? new Date(t.created_at).toLocaleDateString() : "Unknown",
          });
        });

        setHolders(holderEntries);
      } catch (err: any) {
        console.error(err);
        setError("Failed to load batch details.");
      }
    };

    loadBatch();
  }, [batchId]);

  if (error) {
    return <div className="p-8"><p className="text-error">{error}</p></div>;
  }

  if (!batch) {
    return <div className="p-8">{STRINGS.landingPitch}<p>Batch not found.</p></div>;
  }

  // Determine button text based on status/role
  let actionText = "";
  if (batch.status === "active" && batch.registrant === address) {
    actionText = "You are the registrant - you can recall this batch";
  } else if (batch.status === "active" && batch.currentHolder === address) {
    actionText = "You are the current holder - you can propose transfer";
  }

  return (
    <div className="p-6">
      <h2 className="font-display text-xl font-bold mb-4">
        {batch.productName} · {batch.batchId}
      </h2>

      <p className="text-muted-foreground mb-2"><strong>Category:</strong> {batch.category}</p>
      <p className="text-muted-foreground mb-2"><strong>Description:</strong> {batch.description}</p>
      <p className="text-muted-foreground mb-2"><strong>Producer:</strong> {batch.producerName}</p>
      <p className="text-muted-foreground mb-2"><strong>Current holder:</strong> {batch.currentHolder}</p>
      <p className="text-muted-foreground mb-2">
        <strong>Expiry:</strong> {batch.expiry ? new Date(batch.expiry * 1000).toLocaleDateString() : "No expiry"}
      </p>
      <p className="text-muted-foreground mb-2"><strong>Status:</strong> {batch.status}</p>
      <p className="text-muted-foreground mb-2"><strong>Flags:</strong> {batch.flagCount}</p>

      <h3 className="font-semibold text-sm mt-6 mb-3">Holder Timeline</h3>
      {holders.length > 0 ? (
        <ol className="text-sm space-y-1">
          {holders.map((h, i) => (
            <li key={i} className="flex items-baseline">
              <span
                className="w-2 h-2 rounded mr-2 flex-shrink-0"
                style={{ background: h.role === "registrant" ? "text-primary" : h.role === "current_holder" ? "text-success" : "text-muted-foreground" }}
              />
              <span>
                <strong>{h.holder?.slice(0, 6) + "..." || "Unknown"}</strong>
                <span className="text-xs text-muted-foreground ml-2">({h.timestamp})</span>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground">No holder transfers found.</p>
      )}

      {actionText && <p className="mt-4 text-sm text-muted-foreground">{actionText}</p>}
    </div>
  );
}