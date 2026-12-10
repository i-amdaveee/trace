export const shortAddr = (a: string) => (a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a);
export const shortId = (a: string) => (a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a);
export const fmtDate = (iso: string | number) =>
  new Date(typeof iso === "number" ? iso * 1000 : iso).toLocaleDateString(undefined, { dateStyle: "medium" });
