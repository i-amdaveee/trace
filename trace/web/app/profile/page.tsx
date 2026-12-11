"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { Loader2 } from "lucide-react";
import { GlassCard, PageShell } from "@/components/page-shell";
import { Button, Field } from "@/components/ui";
import { getMyProfile, validateProfile, type Profile, type ProfileErrors } from "@/lib/profile";
import { useAuth } from "@/lib/use-auth";

const EMPTY: Profile = { username: "", email: "", company: "", website: "", contact: "" };

function ProfileForm() {
  const { ready, authenticated, address } = useAuth();
  const { user, getAccessToken } = usePrivy();
  const router = useRouter();
  const next = useSearchParams()?.get("next");
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/my-batches";

  const [form, setForm] = useState<Profile>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !authenticated) router.replace(`/sign-in?next=${encodeURIComponent("/profile")}`);
  }, [ready, authenticated, router]);

  const loginEmail = user?.email?.address ?? "";
  useEffect(() => {
    if (!ready || !authenticated) return;
    getAccessToken()
      .then(getMyProfile)
      .then((p) => setForm(p ?? { ...EMPTY, email: loginEmail }))
      .catch(() => setForm({ ...EMPTY, email: loginEmail }))
      .finally(() => setLoaded(true));
  }, [ready, authenticated, getAccessToken, loginEmail]);

  const set = (k: keyof Profile) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: k === "username" ? e.target.value.toLowerCase() : e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const found = validateProfile(form);
    setErrors(found);
    if (Object.keys(found).length || !address) return;
    setBusy(true);
    setMessage(null);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...form, address }) });
      const out = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (res.ok) {
        router.replace(dest);
        return;
      }
      if (out.error === "username_taken") setErrors({ username: "That username is taken." });
      else setMessage(out.message ?? (out.error === "not_configured" ? "Profiles aren't switched on yet." : "We couldn't save that. Please try again."));
    } catch {
      setMessage("We couldn't save that. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready || !authenticated || !loaded) {
    return <GlassCard><p className="flex items-center justify-center gap-2 py-8 text-ink-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…</p></GlassCard>;
  }

  return (
    <GlassCard>
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Your <em className="text-brand-700">profile</em></h1>
      <p className="mt-2 text-ink-600">Pick a username so people can hand batches to you by name. Your email stays private.</p>

      <form className="mt-6 space-y-4" onSubmit={save} noValidate>
        <Field label="Username" value={form.username} onChange={set("username")} error={errors.username} maxChars={20} placeholder="kilima-roasters" autoComplete="username" spellCheck={false} helper="Public. Lowercase letters, numbers and hyphens." />
        <Field label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} placeholder="you@company.com" autoComplete="email" helper="Private. Only used for account notices." />
        <Field label="Company name (optional)" value={form.company} onChange={set("company")} error={errors.company} maxChars={80} placeholder="Kilima Roasters Ltd" autoComplete="organization" />
        <Field label="Website (optional)" value={form.website} onChange={set("website")} error={errors.website} placeholder="example.com" autoComplete="url" />
        <Field label="Public contact (optional)" value={form.contact} onChange={set("contact")} error={errors.contact} maxChars={120} placeholder="hello@company.com or +254…" helper="Shown to buyers on your batches." />
        {message && <p role="alert" className="text-sm text-danger-600">{message}</p>}
        <Button type="submit" className="w-full" loading={busy}>Save profile</Button>
      </form>
    </GlassCard>
  );
}

export default function ProfilePage() {
  return (
    <PageShell>
      <Suspense>
        <ProfileForm />
      </Suspense>
    </PageShell>
  );
}
