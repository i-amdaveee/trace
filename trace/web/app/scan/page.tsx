"use client";

import { useState } from "react";

export default function ScanPage() {
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div>
      {status && (
        <div>
          <h3>{status}</h3>
        </div>
      )}
      <button onClick={() => setStatus("genuine")}>Test</button>
    </div>
  );
}