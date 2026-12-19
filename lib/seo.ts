import type { Metadata } from "next";

// =============================================================================
// SEO helpers — one place that builds per-page metadata so every route gets a
// self-referencing canonical, consistent OpenGraph and a Twitter card.
// =============================================================================

export const SITE_URL = "https://unovia.in";
export const SITE_NAME = "UNoviA Consulting";
export const DEFAULT_OG_IMAGE = "/opengraph-image";

interface PageMetadataOptions {
  title: string;
  description: string;
  /** Route path starting with "/" (e.g. "/services"). Used for the canonical. */
  path: string;
  type?: "website" | "article";
  keywords?: string[];
  /** Absolute URL or site-relative image path. */
  image?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
}

export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  keywords,
  image,
  publishedTime,
  modifiedTime,
  noindex,
}: PageMetadataOptions): Metadata {
  const canonical = path === "/" ? "/" : path;
  const ogImage = image ?? DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: "en_IN",
      type,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      ...(type === "article"
        ? { publishedTime, modifiedTime }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
    ...(noindex
      ? { robots: { index: false, follow: false } }
      : { robots: { index: true, follow: true } }),
  };
}
