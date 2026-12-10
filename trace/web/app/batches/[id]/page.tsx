import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function BatchDetailPage() {
  return (
    <section className="min-h-screen bg-surface p-4 sm:p:6">
      <div className="max-w-2xl mx-auto">
        {/* Header card */}
        <Card className="h-24 border-border rounded-xl p-4 mb-6">
          <h1 className="font-display text-xl font-bold">Product Name</h1>
          <Badge variant="active">Active</Badge>
        </Card>

        {/* Details check banner */}
        <Card className="bg-success-10 border border-success/20 mb-6">
          <p className="font-body text-success text-sm">
            These details match the public record.
          </p>
        </Card>

        {/* Summary card */}
        <Card>
          <p className="font-body text-ink-600 mb-2"><strong>Made by:</strong> Joe's Coffee Farm</p>
          <p className="font-body text-ink-600 mb-2"><strong>Category:</strong> Food & Beverage</p>
          <p className="font-body text-ink-600 mb-2"><strong>Units:</strong> 120</p>
          <p className="font-body text-ink-600 mb-2"><strong>Expires:</strong> 12 Mar 2027</p>
          <p className="font-body text-ink-600">
            <strong>Seller status:</strong>
            <Badge variant="active">New seller</Badge>
          </p>
        </Card>

        {/* Journey timeline */}
        <h2 className="font-display text-base font-semibold mb-3">Journey</h2>
        <div className="space-y-2">
          <div className="flex items-baseline">
            <div className="w-3 h-3 rounded-full bg-brand-700"></div>
            <span className="text-[12px] text-ink-600 ml-2">Maker - 12 Mar 2027</span>
          </div>
          <div className="flex items-baseline">
            <div className="w-3 h-3 rounded-full bg-brand-100 accent-500 ring"></div>
            <span className="text-[12px] text-ink-600 ml-2">Holder - 12 Mar 2027, 10:42</span>
          </div>
        </div>

        {/* Reports */}
        <h2 className="font-display text-base font-semibold mb-3 mt-6">Reports</h2>
        <p className="font-body text-ink-600">No reports yet.</p>

        {/* Actions */}
        <div className="mt-6 flex flex-col sm:flex-row gap-2">
          <Button variant="primary">Hand over this batch</Button>
          <Button variant="ghost" color="danger">
            Recall this batch
          </Button>
        </div>
      </div>
    </section>
  );
}