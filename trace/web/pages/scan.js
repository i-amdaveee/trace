export default function ScanPage() {
  const [mode, setMode] = useState("paste");
  const [batchId, setBatchId] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const claimUnit = async () => {
    setLoading(true);
    setStatus("");
    
    try {
      const { data } = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId, unitCode }),
      });
      const result = await data.json();
      
      setStatus(result.status || "error");
      setLoading(false);
    } catch (err) {
      setStatus("error");
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-surface p-6 sm:p-8">
      <div className="max-w-2xl mx-auto">
        <h2 className="font-display text-2xl font-bold mb-6">Scan Unit</h2>
        
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-6 mb-8">
          <h3 className="font-semibold text-sm mb-3">Scan methods</h3>
          <div className="space-y-3">
            <div>
              <p className="text-muted">Paste link or QR data</p>
              <input
                type="text"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="Enter batch ID or paste QR data"
                className="mt-1 block w-full rounded-md border px-3 py-2"
              />
            </div>
            <div>
              <p className="text-muted">Or unit code</p>
              <input
                type="text"
                value={unitCode}
                onChange={(e) => setUnitCode(e.target.value)}
                placeholder="Enter unit code"
                className="mt-1 block w-full rounded-md border px-3 py-2"
              />
            </div>
          </div>
          <button
            onClick={claimUnit}
            className="mt-4 w-full inline-flex min-h-12 items-center rounded-lg bg-primary px-8 py-3 font-medium text-on-primary transition-colors hover:bg-primary-dark"
            disabled={loading}
          >
            {loading ? "Claiming…" : "Check Unit"}
          </button>
        </div>

        {status && (
          <div className="mt-8 p-4 rounded-xl {status === "Genuine" ? "bg-success/10 border border-success/20" : status === "Already used: possible clone" ? "bg-error/10 border border-error/20" : "bg-warning/10 border border-warning/20"}">
            <h3 className="font-semibold text-sm mb-2">{status}</h3>
            <p className="text-xs text-muted">
              This is the first valid scan of this unit, claiming it as genuine.
              A second scan of the same unit would show "Already used: possible clone."
            </p>
          </div>
        )}
      </div>
    </section>
  );
}