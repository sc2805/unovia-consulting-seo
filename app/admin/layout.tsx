import type { Metadata } from "next";

// The admin page is a client component, so it cannot export metadata itself.
// This layout keeps /admin out of search indexes.
export const metadata: Metadata = {
  title: "Admin",
  alternates: { canonical: "/admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
