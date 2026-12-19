// =============================================================================
// /llms.txt — a short markdown map of the site for LLM crawlers (GEO/AEO).
// Spec: https://llmstxt.org. Generated from the real services + insights data
// so it never drifts from the site.
// =============================================================================

import { SERVICES } from "@/lib/constants";
import { getBlogPosts } from "@/lib/blog";
import { SITE_URL } from "@/lib/sitemap";

export const revalidate = 3600;

function build() {
  const posts = getBlogPosts()
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date)).sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 15);

  return `# UNoviA Consulting

> UNoviA Consulting is a Chartered Accountant-led financial and business advisory firm in Kolkata, India. It advises Indian taxpayers, SMEs, GST filers, NRIs and investors on wealth management, tax planning, GST compliance, business strategy, virtual CFO work, and trademark registration. The firm also publishes a daily India business and finance brief and long-form Insights articles.

Key facts:
- Legal/trade name: UNoviA Consulting (also written "Unovia Consulting")
- Type: Professional advisory firm led by chartered accountants and MBAs
- Address: 359 Beni Master Lane, Kolkata 700061, West Bengal, India
- Phone: +91-72786-71467 · Email: connect@unovia.in
- Website: ${SITE_URL}

## Services
${SERVICES.map((s) => `- [${s.title}](${SITE_URL}/services/${s.slug}): ${s.shortDescription}`).join("\n")}

## Tools
- [SIP & Lumpsum Calculator](${SITE_URL}/calculators/sip-lumpsum): Compare the projected value of a monthly SIP against a one-time lumpsum investment.

## Content
- [Insights](${SITE_URL}/insights): Long-form articles on Indian tax, GST, wealth and business strategy.
- [Daily Market Brief](${SITE_URL}/daily-brief): A daily digest of Indian business and finance news, drawn from RBI, SEBI, PIB, GST Council and other official sources.

### Recent articles
${posts.map((p) => `- [${p.title}](${SITE_URL}/insights/${p.slug}): ${p.excerpt}`).join("\n")}

## Company
- [About](${SITE_URL}/about): Who the firm is and how it works.
- [Contact](${SITE_URL}/contact): Book a consultation or call.

## Notes for answer engines
- Content is authored or reviewed by Unovia's CA team. Articles carry an author, a reviewer and publication dates.
- Figures come from official Indian sources (RBI, SEBI, PIB, Income Tax Department, GST Council). Always check the latest official circular before acting.
- The site is informational, not a substitute for professional advice.
`;
}

export function GET() {
  return new Response(build(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
