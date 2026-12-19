import { SERVICES } from "@/lib/constants";
import { getBlogPosts } from "@/lib/blog";
import { getNewsData } from "@/lib/daily-news-service";

export const SITE_URL = "https://unovia.in";

export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
}

const STATIC_ROUTES: SitemapEntry[] = [
  { url: "/", changeFrequency: "monthly", priority: 1 },
  { url: "/about", changeFrequency: "monthly", priority: 0.8 },
  { url: "/services", changeFrequency: "monthly", priority: 0.9 },
  { url: "/insights", changeFrequency: "weekly", priority: 0.8 },
  { url: "/contact", changeFrequency: "monthly", priority: 0.7 },
  { url: "/daily-brief", changeFrequency: "daily", priority: 0.6 },
  { url: "/calculators/sip-lumpsum", changeFrequency: "monthly", priority: 0.6 },
  { url: "/privacy-policy", changeFrequency: "monthly", priority: 0.3 },
  { url: "/terms-of-use", changeFrequency: "monthly", priority: 0.3 },
];

export function pageEntries(): SitemapEntry[] {
  const now = new Date();
  return STATIC_ROUTES.map((route) => ({ ...route, lastModified: now }));
}

export function serviceEntries(): SitemapEntry[] {
  const now = new Date();
  return SERVICES.map((service) => ({
    url: `/services/${service.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));
}

export function insightEntries(): SitemapEntry[] {
  return getBlogPosts().map((post) => {
    const modified = new Date(post.updatedDate || post.date);
    return {
      url: `/insights/${post.slug}`,
      lastModified: isNaN(modified.getTime()) ? undefined : modified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    };
  });
}

export function dailyBriefEntries(): SitemapEntry[] {
  const now = new Date();
  const { lastUpdated, articles } = getNewsData();
  const fallbackDate = lastUpdated ? new Date(lastUpdated) : now;
  const seenSlugs = new Set<string>();

  return articles
    .filter((article) => {
      if (!article.slug || seenSlugs.has(article.slug)) return false;
      seenSlugs.add(article.slug);
      return true;
    })
    .map((article) => {
      const pubDate = article.pubDate ? new Date(article.pubDate) : fallbackDate;
      return {
        url: `/daily-brief/${article.slug}`,
        lastModified: isNaN(pubDate.getTime()) ? fallbackDate : pubDate,
        changeFrequency: "daily" as const,
        priority: 0.4,
      };
    });
}

/** Serialize entries to a urlset XML document. */
export function toUrlset(entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${SITE_URL}${entry.url}</loc>${
        entry.lastModified ? `\n    <lastmod>${entry.lastModified.toISOString()}</lastmod>` : ""
      }${entry.changeFrequency ? `\n    <changefreq>${entry.changeFrequency}</changefreq>` : ""}${
        entry.priority !== undefined ? `\n    <priority>${entry.priority}</priority>` : ""
      }
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

export function xmlResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
