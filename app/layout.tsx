import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WhatsAppFloat from "@/components/ui/WhatsAppFloat";
import "./globals.css";

// =============================================================================
// Root Layout — Wraps all pages with Navbar, Footer, and global metadata
// =============================================================================

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://unovia.in"),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "UNoviA Consulting — Strategic Financial & Business Advisory",
    template: "%s | UNoviA Consulting",
  },
  description:
    "Premium financial consultancy powered by expert CAs and MBAs, offering wealth management, tax planning, GST advisory, and business consulting from Kolkata, India.",
  keywords: [
    "wealth management",
    "tax consultancy",
    "GST advisory",
    "business consulting",
    "financial advisory",
    "tax planning India",
    "GST compliance",
    "virtual CFO services",
    "trademark registration India",
    "Kolkata financial advisory",
    "CA firm Kolkata",
    "Unovia Consulting",
  ],
  authors: [{ name: "UNoviA Consulting" }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Unovia Consulting",
    url: "/",
    title: "Unovia Consulting — Strategic Financial & Business Advisory",
    description:
      "Expert wealth management, tax planning, GST advisory, and business consulting by qualified CAs and MBAs.",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "UNoviA Consulting" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Unovia Consulting — Strategic Financial & Business Advisory",
    description:
      "Expert wealth management, tax planning, GST advisory, and business consulting.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
  // Search Console / Bing Webmaster verification, set in the environment so no
  // token is ever committed. Restart the server after changing them.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <Navbar />
        <main>{children}</main>
        <Footer />
        <WhatsAppFloat />
        <Analytics />
        {gaId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
