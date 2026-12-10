"use client";
import { useEffect, useState } from "react";
import { STRINGS } from "@/lib/strings";

export default function PrintQRSheet() {
  const [batchId, setBatchId] = useState("");
  const [productName, setProductName] = useState("");
  const [unitCodes, setUnitCodes] = useState<[number, string][]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (batchId) {
      const codes: [number, string][] = [];
      for (let i = 0; i < 24; i++) {
        codes.push([i + 1, `0x${Math.random().toString(36).substring(2, 20)}`]);
      }
      setUnitCodes(codes);
      setLoading(false);
    }
  }, [batchId]);

  return (
    <div>
      <h2>Print QR Sheet</h2>
      <p>Batch: {batchId}</p>
      {unitCodes.map(([id, code]) => (
        <div key={id}>
          <span>Unit {id}: {code}</span>
        </div>
      ))}
    </div>
  );
}
