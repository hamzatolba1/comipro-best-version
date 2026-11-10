"use client";

import React from "react";
import { LoaderCircle, Trash2 } from "lucide-react";

export function ConfirmedDeleteButton({
  label,
  title,
  description,
  confirmationLabel,
  confirmationPhrase,
  cancelLabel = "Cancel",
  onDelete,
  disabled = false,
}: {
  label: string;
  title: string;
  description: string;
  confirmationLabel: string;
  confirmationPhrase: string;
  cancelLabel?: string;
  onDelete: (confirmation: string) => Promise<void>;
  disabled?: boolean;
}) {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();
  const [open, setOpen] = React.useState(false);
  const [confirmation, setConfirmation] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || confirmation !== confirmationPhrase) return;
    setBusy(true);
    setError("");
    try {
      await onDelete(confirmation);
      setOpen(false);
      setConfirmation("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Deletion failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="r-secondary border-red-500/40 text-red-200 hover:border-red-400/70 hover:text-red-100"
        disabled={disabled}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        <Trash2 size={16} aria-hidden="true" />
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) setOpen(false);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-md border border-red-500/30 bg-card p-6 text-foreground shadow-2xl backdrop:bg-black/70"
      >
        <form onSubmit={submit} className="space-y-5">
          <div>
            <h2 id={titleId} className="text-lg font-bold">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            {confirmationLabel}
            <input
              autoComplete="off"
              autoCapitalize="off"
              className="r-input"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              disabled={busy}
            />
          </label>
          {error && <p role="alert" className="rounded-md border border-red-400/40 bg-red-950/30 p-3 text-sm text-red-200">{error}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="r-secondary" disabled={busy} onClick={() => setOpen(false)}>
              {cancelLabel}
            </button>
            <button
              type="submit"
              className="r-secondary border-red-500/50 bg-red-950/30 text-red-100"
              disabled={busy || confirmation !== confirmationPhrase}
            >
              {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
              {label}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
