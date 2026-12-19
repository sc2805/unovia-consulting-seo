import { SITE_URL, xmlResponse } from "@/lib/sitemap";

export const revalidate = 3600;

const CHILDREN = [
  "/sitemap-pages.xml",
  "/sitemap-services.xml",
  "/sitemap-insights.xml",
  "/sitemap-daily-brief.xml",
];

export function GET() {
  const lastmod = new Date().toISOString();
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${CHILDREN.map(
  (path) => `  <sitemap>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>`
).join("\n")}
</sitemapindex>`;

  return xmlResponse(body);
}
