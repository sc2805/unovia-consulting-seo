import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">404</p>
      <h1 className="mt-4 text-3xl font-bold text-navy sm:text-4xl">Page not found</h1>
      <p className="mt-4 max-w-md text-slate-600">
        The page you are looking for doesn&apos;t exist or has moved. Try one of the
        links below instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-lg bg-navy px-5 py-2.5 text-sm font-medium text-white transition hover:bg-navy/90"
        >
          Go home
        </Link>
        <Link
          href="/services"
          className="rounded-lg border border-navy/20 px-5 py-2.5 text-sm font-medium text-navy transition hover:bg-navy/5"
        >
          Our services
        </Link>
        <Link
          href="/insights"
          className="rounded-lg border border-navy/20 px-5 py-2.5 text-sm font-medium text-navy transition hover:bg-navy/5"
        >
          Insights
        </Link>
      </div>
    </main>
  );
}
