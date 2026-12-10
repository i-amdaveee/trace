"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Crisp, printable SVG QR code. */
export function QrCode({ value, className = "", label }: { value: string; className?: string; label?: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(value, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0f3d2e", light: "#ffffff" } }).then((s) => {
      if (live) setSvg(s);
    });
    return () => {
      live = false;
    };
  }, [value]);
  return (
    <div
      role="img"
      aria-label={label ?? "QR code"}
      className={`aspect-square [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
