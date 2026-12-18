"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { StaffResult } from "@/app/actions";

type Props = {
  title: string;
  /** What's about to happen, shown above the initials box. */
  children: ReactNode;
  confirmText: string;
  pendingText: string;
  tone: "green" | "red";
  onConfirm: (initials: string) => Promise<StaffResult>;
  onClose: () => void;
};

/**
 * A pop-up that asks the stylist for their initials before an action goes
 * through. Uses the browser's own <dialog>, so it traps focus, dims the page,
 * and closes with Esc.
 */
export function InitialsDialog({ title, children, confirmText, pendingText, tone, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector("input")?.focus();
    return () => dialog.close();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const initials = String(new FormData(event.currentTarget).get("initials") ?? "")
      .replace(/[\s.]/g, "")
      .toUpperCase();
    if (!/^[A-Z]{1,4}$/.test(initials)) {
      setError("Please type your initials, using letters only (up to 4).");
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await onConfirm(initials);
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  const confirmClass =
    tone === "green" ? "bg-green-700 text-white hover:bg-green-800" : "bg-red-700 text-white hover:bg-red-800";

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      onCancel={(event) => {
        // Esc key: close, unless it's in the middle of saving.
        event.preventDefault();
        if (!pending) onClose();
      }}
      className="m-auto w-[min(36rem,calc(100vw-2rem))] rounded-2xl border-4 border-gray-900 bg-white p-0 text-gray-900 shadow-2xl backdrop:bg-gray-900/70"
    >
      <form onSubmit={submit} noValidate className="space-y-6 p-6 sm:p-8">
        <h2 id={`${id}-title`} className="text-3xl font-bold">
          {title}
        </h2>
        <div id={`${id}-body`} className="space-y-2 text-xl">
          {children}
        </div>

        <div className="space-y-2">
          <label htmlFor={`${id}-initials`} className="block text-2xl font-bold">
            Your initials
          </label>
          <p id={`${id}-hint`} className="text-lg text-gray-700">
            For example: AD
          </p>
          <input
            id={`${id}-initials`}
            name="initials"
            maxLength={5}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
            className={`block w-44 rounded-lg border-2 bg-white px-4 py-3 text-3xl font-bold uppercase tracking-widest ${
              error ? "border-red-700" : "border-gray-600"
            }`}
          />
          {error && (
            <p id={`${id}-error`} role="alert" className="text-lg font-bold text-red-700">
              <span aria-hidden="true">⚠ </span>
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending}
            className={`min-h-16 rounded-xl px-6 text-xl font-bold disabled:opacity-60 ${confirmClass}`}
          >
            {pending ? pendingText : confirmText}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="min-h-16 rounded-xl border-2 border-gray-700 bg-white px-6 text-xl font-bold hover:bg-gray-100 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
}
