"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border-4 border-red-700 bg-white p-6 sm:p-10">
      <h1 className="text-4xl font-bold">Something went wrong</h1>
      <p className="mt-3 text-xl">Sorry, the page didn&apos;t load. Please try again. If it keeps happening, tell the nurses&apos; station.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 min-h-16 w-full rounded-xl bg-blue-800 px-6 text-2xl font-bold text-white hover:bg-blue-900"
      >
        Try again
      </button>
    </div>
  );
}
