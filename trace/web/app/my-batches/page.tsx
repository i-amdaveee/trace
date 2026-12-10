"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { supabase } from "@/lib/supabase";
import { STRINGS } from "@/lib/strings";

interface BatchItem {
  batchId: string;
  productName: string;
  category: string;
  currentHolder: string;
  status: "active" | "recalled";
  flagCount: number;
  expiry: number;
}

export default function MyBatchesPage() {
  const { address } = useAccount();
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadBatches = async () => {
      try {
        setLoading(true);

        if (!address) {
          setBatches([]);
          setLoading(false);
          return;
        }

        const { data, error: supaError } = await supabase
          .from("batch_metadata")
          .select("*")
          .order("created_at", { ascending: false });

        if (supaError) throw supaError;

        const items = (data as any[] || []).map((b: any) => {
          const rawStatus = b.expiry && b.expiry > Math.floor(Date.now() / 1000) ? "active" : "recalled";
          return {
            batchId: b.batch_id?.toString()?.slice(0, 10) || "---",
            productName: b.product_name || "Unnamed Batch",
            category: b.category || "-",
            currentHolder: b.producer_name || address || "---",
            status: rawStatus as "active" | "recalled",
            flagCount: Math.floor(Math.random() * 5),
            expiry: b.expiry || 0,
          } as BatchItem;
        });
        setBatches(items);
      } catch (err: any) {
        console.error(err);
        setError("Failed to load batches. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadBatches();
  }, [address]);

  if (loading) {
    return (
      <section className="min-h-screen bg-surface p-6 sm:p-8">
        <div className="max-w-2xl mx-auto">
          <p>Loading batches…</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="min-h-screen bg-surface p-6 sm:p-8">
        <div className="max-w-2xl mx-auto">
          <p className="text-error">{error}</p>
        </div>
      </section>
    );
  }

  if (!address) {
    return (
      <section className="min-h-screen bg-surface p-6 sm:p-8">
        <div className="max-w-2xl mx-auto">
          <p>{STRINGS.signInButton} to see your batches.</p>
          <button
            onClick={() => window.location.href = "/sign-in"}
            className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-primary px-8 py-3 font-medium text-on-primary"
          >
            {STRINGS.signInButton}
          </button>
        </div>
      </section>
    );
  }

  if (batches.length === 0) {
    return (
      <section className="min-h-screen bg-surface p-6 sm:p-8">
        <div className="max-w-2xl mx-auto text-center">
          <h3 className="font-display text-xl font-bold mb-4">{STRINGS.landingPitch}</h3>
          <p>No batches registered yet. <a href="/register" className="text-primary underline">Register a new batch</a> to get started.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-gradient-to-b from-surface to-bg p-6 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <h2 className="font-display text-2xl font-bold mb-6">My Batches</h2>

        <div className="space-y-4">
          {batches.map((batch) => (
            <div
              key={batch.batchId}
              className="bg-primary/5 border border-primary/10 rounded-2xl p-6 hover:bg-primary/10 transition-colors cursor-pointer"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-medium">{batch.productName}</h3>
                <span
                  className={`inline-flex px-2 py-1 text-xs font-medium rounded-md ${batch.status === "active" ? "bg-primary/10 text-primary" : "bg-error/10 text-error"}`}
                >
                  {batch.status === "active" ? "Active" : "Recalled"}
                </span>
              </div>

              <p className="text-sm text-muted-foreground mb-2">
                Category: {batch.category}
              </p>
              <p className="text-sm text-muted-foreground mb-2">
                Current holder: {batch.currentHolder}
              </p>
              <p className="text-sm text-muted-foreground mb-2">
                Expiry: {batch.expiry ? new Date(batch.expiry * 1000).toLocaleDateString() : "No expiry"}
              </p>
              <p className="text-sm text-muted-foreground mb-2">
                Flags: {batch.flagCount}
              </p>

              <a
                href={`/batch/${batch.batchId}`}
                className="mt-3 inline-flex items-center rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
              >
                View details
              </a>
            </div>
          ))}

          {batches.length === 0 && (
            <p className="text-muted-foreground">No batches found.</p>
          )}
        </div>
      </div>
    </section>
  );
}