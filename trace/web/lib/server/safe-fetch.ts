import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPrivateIp } from "@/lib/ip";

async function assertPublic(host: string) {
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("blocked_host");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("blocked_host");
}

/**
 * Fetches a small text file from a public https site. Refuses private addresses (including after
 * redirects), non-https links, slow servers and big files, so it can't be turned against our own network.
 */
export async function safeFetchText(url: string, { maxBytes = 4096, timeoutMs = 6000, maxRedirects = 3 } = {}): Promise<{ status: number; text: string }> {
  let current = new URL(url);
  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (current.protocol !== "https:" || current.username || current.password || (current.port && current.port !== "443")) throw new Error("blocked_url");
    await assertPublic(current.hostname);
    const res = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(timeoutMs), headers: { "User-Agent": "TraceVerifier/1.0" } });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("bad_redirect");
      current = new URL(loc, current);
      continue;
    }
    const reader = res.body?.getReader();
    let got = 0;
    const chunks: Uint8Array[] = [];
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.length;
      if (got > maxBytes) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    return { status: res.status, text: new TextDecoder().decode(Buffer.concat(chunks)) };
  }
  throw new Error("too_many_redirects");
}
