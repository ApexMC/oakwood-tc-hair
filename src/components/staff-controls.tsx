"use client";

import { useState, useTransition } from "react";
import { deleteRequest, markDone, markNotDone, stopRepeating, type StaffResult } from "@/app/actions";
import { hallLabel } from "@/lib/format";
import type { RequestStatus } from "@/lib/store/types";
import { InitialsDialog } from "./initials-dialog";

type Props = {
  id: string;
  status: RequestStatus;
  residentName: string;
  hall: string;
  services: string[];
  repeats: boolean;
  /** For a waiting repeat: "Mon, Jan 4 – Fri, Jan 8", the week the next copy will be added for. */
  nextWeekLabel?: string;
};

/**
 * Done / Undo / Stop repeating / Delete buttons. Only rendered for staff; the
 * server checks again. Done and Delete ask for the stylist's initials first.
 */
export function StaffControls({ id, status, residentName, hall, services, repeats, nextWeekLabel }: Props) {
  const [dialog, setDialog] = useState<null | "done" | "delete">(null);
  const [confirmingStop, setConfirmingStop] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(action: (id: string) => Promise<StaffResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action(id);
      if (!result.ok) setError(result.error);
      else setConfirmingStop(false);
    });
  }

  const base = "min-h-14 rounded-lg px-5 text-lg font-bold disabled:opacity-60";
  const plain = `${base} border-2 border-gray-700 bg-white hover:bg-gray-100`;
  const summary = (
    <p>
      <strong>{residentName}</strong> · {hallLabel(hall)} · {services.join(", ")}
    </p>
  );

  return (
    <div className="mt-4 border-t-2 border-gray-200 pt-4">
      {confirmingStop ? (
        <div role="group" aria-labelledby={`stop-${id}`} className="rounded-xl border-2 border-red-700 bg-red-50 p-4">
          <p id={`stop-${id}`} className="text-lg font-bold text-red-800">
            Stop repeating for {residentName}? This request stays on the list, but no new ones will be added.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => run(stopRepeating)}
              className={`${base} bg-red-700 text-white hover:bg-red-800`}
            >
              {pending ? "Saving…" : "Yes, stop repeating"}
            </button>
            <button type="button" autoFocus disabled={pending} onClick={() => setConfirmingStop(false)} className={plain}>
              No, keep repeating
            </button>
          </div>
        </div>
      ) : (
        <>
          {status === "open" && repeats && nextWeekLabel && (
            <p className="mb-3 text-lg">
              <span aria-hidden="true">↻ </span>
              When you mark this done, the next one is added for <strong>{nextWeekLabel}</strong>.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {status === "open" ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => setDialog("done")}
                className={`${base} bg-green-700 text-white hover:bg-green-800`}
              >
                <span aria-hidden="true">✓ </span>
                Mark as done
                <span className="sr-only"> for {residentName}</span>
              </button>
            ) : (
              <button type="button" disabled={pending} onClick={() => run(markNotDone)} className={plain}>
                {pending ? "Saving…" : "Undo: move back to waiting"}
                <span className="sr-only"> ({residentName})</span>
              </button>
            )}
            {status === "open" && repeats && (
              <button type="button" disabled={pending} onClick={() => setConfirmingStop(true)} className={plain}>
                Stop repeating<span className="sr-only"> for {residentName}</span>
              </button>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => setDialog("delete")}
              className={`${base} border-2 border-red-700 bg-white text-red-700 hover:bg-red-50`}
            >
              Delete<span className="sr-only"> the request for {residentName}</span>
            </button>
          </div>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 text-lg font-bold text-red-700">
          <span aria-hidden="true">⚠ </span>
          {error}
        </p>
      )}

      {dialog === "done" && (
        <InitialsDialog
          title="Mark as done?"
          confirmText="✓ Mark as done"
          pendingText="Saving…"
          tone="green"
          onConfirm={(initials) => markDone(id, initials)}
          onClose={() => setDialog(null)}
        >
          {summary}
          {repeats && nextWeekLabel && (
            <p>
              <span aria-hidden="true">↻ </span>
              The next one will be added for <strong>{nextWeekLabel}</strong>.
            </p>
          )}
        </InitialsDialog>
      )}

      {dialog === "delete" && (
        <InitialsDialog
          title="Delete this request?"
          confirmText="Yes, delete it"
          pendingText="Deleting…"
          tone="red"
          onConfirm={(initials) => deleteRequest(id, initials)}
          onClose={() => setDialog(null)}
        >
          {summary}
          <p>It will be taken off the list for everyone. This can&apos;t be undone.</p>
        </InitialsDialog>
      )}
    </div>
  );
}
