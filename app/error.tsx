"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Report to the console; a real deployment would forward this to monitoring.
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Error</p>
      <h1 className="mt-4 text-3xl font-bold text-navy sm:text-4xl">Something went wrong</h1>
      <p className="mt-4 max-w-md text-slate-600">
        We hit an unexpected problem loading this page. Please try again.
      </p>
      <button
        onClick={reset}
        className="mt-8 rounded-lg bg-navy px-5 py-2.5 text-sm font-medium text-white transition hover:bg-navy/90"
      >
        Try again
      </button>
    </main>
  );
}
