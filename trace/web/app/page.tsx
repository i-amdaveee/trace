import { Search, PackageCheck, ArrowLeftRight, ScanLine } from "lucide-react";
import { Banner, Badge, Button, Card } from "@/components/ui";
import { STRINGS } from "@/lib/strings";

export default function Home() {
  return (
    <section className="min-h-screen bg-surface p-4 sm:p:6">
      <div className="max-w-2xl mx-auto">
        {/* Demo Banner */}
        <Banner />

        <header className="border-b border-line pb-2 sm:pb-4 mb-6">
          <div className="max-w-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PackageCheck className="h-5 w-5 brand-700" />
              <span className="font-display text-xl font-bold brand-900">Supply Trace</span>
            </div>
            <Badge variant="demo">Demo only: test network, no real money.</Badge>
          </div>
        </header>

        {/* Hero */}
        <h1 className="font-display text-3xl lg:text-3xl font-bold tracking-tight mb-2">
          Is this product real? Scan to find out.
        </h1>
        <p className="font-body text-ink-600 mb-6">
          Supply Trace lets makers and sellers prove their products are genuine. Anyone can check in seconds.
        </p>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-2">
          {/* Primary action */}
          <Button variant="accent" className="justify-center">
            <ScanLine className="h-5 w-5 mr-3" />Scan a product
          </Button>

          {/* Secondary action */}
          <Button variant="secondary" className="justify-center">
            Sign in to register products
          </Button>
        </div>

        {/* How it works */}
        <h2 className="font-display text-2xl font-semibold mb-4">How it works</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Register Card */}
          <Card>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <PackageCheck className="h-5 w-5 brand-100 rounded-circle" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold mb-2">Package</h3>
                <p className="font-body text-ink-600">
                  Makers add a batch and print a QR code for every unit.
                </p>
              </div>
            </div>
          </Card>

          {/* Hand over Card */}
          <Card>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <ArrowLeftRight className="h-5 w-5 brand-100 rounded-circle" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold mb-2">Hand over</h3>
                <p className="font-body text-ink-600">
                  Each seller passes the batch on, so its journey is on record.
                </p>
              </div>
            </div>
          </Card>

          {/* Scan Card */}
          <Card>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <ScanLine className="h-5 w-5 brand-100 rounded-circle" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold mb-2">Scan</h3>
                <p className="font-body text-ink-600">
                  Buyers scan a pack. A real code works once.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 text-[14px] text-ink-600">
        Demo on a test network. Not an official verification system.
      </footer>
    </section>
  );
}