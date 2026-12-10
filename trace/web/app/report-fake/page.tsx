"use client";

import { useState } from "react";

export default function ReportFakePage() {
  const [step, setStep] = useState(1);
  return (
    <div>
      <h1>Report a problem</h1>
      <p>Step: {step}</p>
    </div>
  );
}