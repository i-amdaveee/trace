import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";

export default function MyBatchesPage() {
  return (
    <section className="min-h-screen bg-surface p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-2xl font-bold mb-4">My batches</h1>

        {/* New batch button */}
        <Button variant="primary" className="w-full mb-4">
          <Package className="h-5 w-5 mr-2" />New batch
        </Button>

        {/* Filter chips */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <Button variant="secondary" className="text-sm">
            All
          </Button>
          <Button variant="secondary" className="text-sm">
            Active
          </Button>
          <Button variant="danger" className="text-sm">
            Recalled
          </Button>
          <Button variant="secondary" className="text-sm">
            Reported
          </Button>
        </div>

        {/* Batches grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Batch card skeleton during loading */}
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />

          {/* Empty state */}
          {!true && (
            <EmptyState
              icon={Package}
              title="No batches yet"
              description="Register your first batch to get QR codes for your products."
              buttonText="Register a batch"
            />
          )}
        </div>
      </div>
    </section>
  );
}