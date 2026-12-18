"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";

/**
 * Filters the request list as you type. The search goes in the address
 * (?q=...) so it survives refreshes and switching between Waiting and Done.
 */
export function SearchBox({ initialQuery, view }: { initialQuery: string; view: "waiting" | "done" }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    clearTimeout(timer.current);
    const params = new URLSearchParams();
    if (view === "done") params.set("view", "done");
    if (text.trim()) params.set("q", text.trim());
    const query = params.toString();
    startTransition(() => router.replace(query ? `/?${query}` : "/", { scroll: false }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search(value);
  }

  return (
    <form role="search" onSubmit={onSubmit} className="space-y-2">
      <label htmlFor="search" className="block text-xl font-bold">
        Search
      </label>
      <p id="search-hint" className="text-lg text-gray-700">
        Type a name, a service, or a date (like 12/21 or Dec 21).
      </p>
      <div className="flex gap-3">
        <input
          ref={input}
          id="search"
          type="search"
          value={value}
          onChange={(event) => {
            const text = event.target.value;
            setValue(text);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => search(text), 300);
          }}
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          aria-describedby="search-hint"
          className="min-h-16 w-full min-w-0 rounded-lg border-2 border-gray-600 bg-white px-4 text-xl"
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              search("");
              input.current?.focus();
            }}
            className="min-h-16 shrink-0 rounded-lg border-2 border-gray-700 bg-white px-5 text-lg font-bold hover:bg-gray-100"
          >
            Clear
          </button>
        )}
      </div>
    </form>
  );
}
