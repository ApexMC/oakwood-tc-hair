"use client";

import { useActionState, useState } from "react";
import type { LoginState } from "@/app/actions";

type Props = {
  action: (prev: LoginState, formData: FormData) => Promise<LoginState>;
  label: string;
  buttonText: string;
  next?: string;
};

/** One big password box with a show/hide button. Used for both logins. */
export function PasswordForm({ action, label, buttonText, next }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  const [visible, setVisible] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="space-y-2">
        <label htmlFor="password" className="block text-xl font-bold">
          {label}
        </label>
        <div className="flex gap-3">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            required
            autoFocus
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={state?.error ? true : undefined}
            aria-describedby={state?.error ? "password-error" : undefined}
            className={`min-h-16 w-full min-w-0 rounded-lg border-2 bg-white px-4 text-xl ${
              state?.error ? "border-red-700" : "border-gray-600"
            }`}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-pressed={visible}
            className="min-h-16 shrink-0 rounded-lg border-2 border-gray-600 bg-white px-4 text-lg font-bold hover:bg-gray-100"
          >
            {visible ? "Hide" : "Show"}
          </button>
        </div>
        {state?.error && (
          <p id="password-error" role="alert" className="text-lg font-bold text-red-700">
            <span aria-hidden="true">⚠ </span>
            {state.error}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="min-h-16 w-full rounded-xl bg-blue-800 px-6 text-2xl font-bold text-white hover:bg-blue-900 disabled:bg-gray-500"
      >
        {pending ? "Checking…" : buttonText}
      </button>
    </form>
  );
}
