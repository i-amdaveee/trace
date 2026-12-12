"use client";

import { AlertDialog } from "@animate-ui/react/primitives/base-ui/alert-dialog";
import { Button } from "@/components/ui";
import { NAME_LOCK_DAYS } from "@/lib/name-lock";

/** "Are you sure?" shown before a username / company name is saved, because it can't be changed for 14 days. */
export function ConfirmNameDialog({ open, username, company, busy, onConfirm, onCancel }: { open: boolean; username: string; company: string; busy?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(o) => { if (!o && !busy) onCancel(); }}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[70] bg-ink-900/40 backdrop-blur-sm" />
        <AlertDialog.Viewport className="fixed inset-0 z-[70] grid place-items-center p-4">
          <AlertDialog.Popup className="w-full max-w-sm rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_-20px_rgba(15,61,46,0.45)] outline-none sm:p-8">
            <AlertDialog.Title className="font-display text-3xl leading-tight tracking-tight">Is this the name you want?</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-ink-600">
              Once saved, you can&apos;t change your username or company name for {NAME_LOCK_DAYS} days.
            </AlertDialog.Description>
            <dl className="mt-5 space-y-2 rounded-2xl bg-brand-100/60 p-4 text-sm">
              <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">Username</dt><dd className="font-display text-2xl">@{username}</dd></div>
              {company && <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-600">Company name</dt><dd className="font-medium">{company}</dd></div>}
            </dl>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
              <Button className="w-full sm:w-auto" loading={busy} onClick={onConfirm}>Yes, that&apos;s it</Button>
              <Button className="w-full sm:w-auto" variant="ghost" disabled={busy} onClick={onCancel}>Go back</Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
