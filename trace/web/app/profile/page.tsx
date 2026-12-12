"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { BadgeCheck, Loader2 } from "lucide-react";
import { GlassCard, PageShell } from "@/components/page-shell";
import { Button, Field } from "@/components/ui";
import { getMyProfile, normalizeWebsite, validateProfile, verifyLine, type Profile, type ProfileErrors } from "@/lib/profile";
import { ConfirmNameDialog } from "@/components/confirm-name";
import { fmtUnlock, identityChanged } from "@/lib/name-lock";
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
  const [saved, setSaved] = useState<Profile | null>(null); // what is stored on the server
  const [justSaved, setJustSaved] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !authenticated) router.replace(`/sign-in?next=${encodeURIComponent("/profile")}`);
  }, [ready, authenticated, router]);

  const loginEmail = user?.email?.address ?? "";
  useEffect(() => {
    if (!ready || !authenticated) return;
    getAccessToken()
      .then(getMyProfile)
      .then((p) => { setSaved(p); setForm(p ?? { ...EMPTY, email: loginEmail }); })
      .catch(() => setForm({ ...EMPTY, email: loginEmail }))
      .finally(() => setLoaded(true));
  }, [ready, authenticated, getAccessToken, loginEmail]);

  const set = (k: keyof Profile) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [k]: k === "username" ? e.target.value.toLowerCase() : e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const lockMs = saved?.identityLockedUntil ? Date.parse(saved.identityLockedUntil) : 0;
  const nameLocked = lockMs > Date.now();

  /** Validates, and asks "are you sure?" first when the username or company name is new or changing. */
  function requestSave(e: React.FormEvent) {
    e.preventDefault();
    const found = validateProfile(form);
    setErrors(found);
    if (Object.keys(found).length || !address) return;
    if (!nameLocked && identityChanged(saved, { username: form.username.trim(), company: form.company })) setConfirmOpen(true);
    else void save();
  }

  async function save() {
    setConfirmOpen(false);
    setBusy(true);
    setMessage(null);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/profile", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ ...form, address }) });
      const out = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (res.ok) {
        const fresh = await getMyProfile(token).catch(() => null);
        setSaved(fresh);
        if (fresh?.website && !fresh.websiteVerified) {
          setJustSaved(true); // stay here so they can verify the website, or continue
          return;
        }
        router.replace(dest);
        return;
      }
      if (out.error === "username_taken") setErrors({ username: "That username is taken." });
      else if (out.error === "name_locked") {
        setMessage(out.message ?? "Your name is locked for now.");
        setSaved(await getMyProfile(token).catch(() => saved));
      }
      else setMessage(out.message ?? (out.error === "not_configured" ? "Profiles aren't switched on yet." : "We couldn't save that. Please try again."));
    } catch {
      setMessage("We couldn't save that. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function checkWebsite() {
    setChecking(true);
    setVerifyMsg(null);
    try {
      const token = await getAccessToken();
      const res = await fetch("/api/verify-website", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const out = (await res.json().catch(() => ({}))) as { verified?: boolean; message?: string };
      if (out.verified) {
        setSaved(await getMyProfile(token));
        setVerifyMsg(null);
      } else setVerifyMsg(out.message ?? "We couldn't verify that yet. Try again in a moment.");
    } catch {
      setVerifyMsg("We couldn't check right now. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  const websiteSaved = !!saved?.website && saved.website === (form.website ? (normalizeWebsite(form.website) ?? "") : "");

  if (!ready || !authenticated || !loaded) {
    return <GlassCard><p className="flex items-center justify-center gap-2 py-8 text-ink-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…</p></GlassCard>;
  }

  return (
    <GlassCard>
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">Your <em className="text-brand-700">profile</em></h1>
      <p className="mt-2 text-ink-600">Pick a username so people can hand batches to you by name. Your email stays private.</p>

      <form className="mt-6 space-y-4" onSubmit={requestSave} noValidate>
        <Field label="Username" value={form.username} onChange={set("username")} error={errors.username} maxChars={20} placeholder="kilima-roasters" autoComplete="username" spellCheck={false} disabled={nameLocked} helper={nameLocked ? `Locked until ${fmtUnlock(lockMs)}.` : "Public. Lowercase letters, numbers and hyphens. Can't be changed for 14 days once saved."} />
        <Field label="Email" type="email" value={form.email} onChange={set("email")} error={errors.email} placeholder="you@company.com" autoComplete="email" helper="Private. Only used for account notices." />
        <Field label="Company name (optional)" value={form.company} onChange={set("company")} error={errors.company} maxChars={80} placeholder="Kilima Roasters Ltd" autoComplete="organization" disabled={nameLocked} helper={nameLocked ? `Locked until ${fmtUnlock(lockMs)}.` : undefined} />
        <Field label="Website (optional)" value={form.website} onChange={set("website")} error={errors.website} placeholder="example.com" autoComplete="url" />
        <Field label="Public contact (optional)" value={form.contact} onChange={set("contact")} error={errors.contact} maxChars={120} placeholder="hello@company.com or +254…" helper="Shown to buyers on your batches." />
        {message && <p role="alert" className="text-sm text-danger-600">{message}</p>}
        <Button type="submit" className="w-full" loading={busy}>Save profile</Button>
      </form>

      <ConfirmNameDialog open={confirmOpen} username={form.username.trim().toLowerCase()} company={form.company.trim()} busy={busy} onConfirm={() => void save()} onCancel={() => setConfirmOpen(false)} />

      {websiteSaved && saved && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-4 text-sm">
          {saved.websiteVerified ? (
            <p className="flex items-center gap-2 font-semibold text-success-600"><BadgeCheck className="h-5 w-5" aria-hidden /> Website verified</p>
          ) : (
            <>
              <p className="font-semibold">Verify your website</p>
              <p className="mt-1 text-ink-600">Buyers see a &quot;Verified&quot; badge when we can confirm the site is yours. Publish this one line at <code className="break-all">{saved.website}/.well-known/trace.txt</code>:</p>
              <code className="mt-2 block break-all rounded-xl bg-brand-100/60 p-3 font-mono text-[12px]">{address ? verifyLine(address) : "…"}</code>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button type="button" variant="secondary" loading={checking} onClick={checkWebsite}>Check now</Button>
                {justSaved && <Button type="button" variant="ghost" onClick={() => router.replace(dest)}>Skip for now</Button>}
              </div>
              {verifyMsg && <p role="alert" className="mt-2 text-danger-600">{verifyMsg}</p>}
            </>
          )}
        </div>
      )}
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
