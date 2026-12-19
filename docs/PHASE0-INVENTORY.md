# Phase 0 — Inventory & Gap List

Read-only audit of the existing site (Next.js 14.2 App Router, TypeScript, Tailwind), done before any code was written. It is the baseline the later phases were measured against.

## 1. Routes (`app/`)

| Route | File | Type | Purpose |
|---|---|---|---|
| `/` | `app/page.tsx` | Static | Home: hero, services, trust, testimonials, insights preview, CTA |
| `/about` | `app/about/page.tsx` | Static | Firm overview, team, values |
| `/services` | `app/services/page.tsx` | Static | Service overview grid |
| `/services/[slug]` | `app/services/[slug]/page.tsx` | SSG (`generateStaticParams`) | Service detail pages with Service schema |
| `/insights` | `app/insights/page.tsx` | Static | Article hub |
| `/insights/[slug]` | `app/insights/[slug]/page.tsx` | SSG | Article pages with BlogPosting + FAQPage schema |
| `/daily-brief` | `app/daily-brief/page.tsx` | Static | Today's news digest |
| `/daily-brief/[slug]` | `app/daily-brief/[slug]/page.tsx` | SSG | Single brief item |
| `/calculators/sip-lumpsum` | `app/calculators/sip-lumpsum/page.tsx` | Static | Interactive SIP vs lumpsum calculator |
| `/contact` | `app/contact/page.tsx` | Static | Contact form |
| `/privacy-policy`, `/terms-of-use` | respective `page.tsx` | Static | Legal pages |
| `/admin` | `app/admin/page.tsx` (+ `layout.tsx`) | Client, cookie-gated | Content/SEO control center |
| `/sitemap.xml` | `app/sitemap.xml/route.ts` | Dynamic | Sitemap index |
| `/sitemap-pages.xml`, `/sitemap-services.xml`, `/sitemap-insights.xml`, `/sitemap-daily-brief.xml` | `app/sitemap-*.xml/route.ts` | Dynamic | Section sitemaps |
| `/robots.txt` | `app/robots.ts` | Dynamic | Robots with AI crawler rules |
| `/llms.txt` | `app/llms.txt/route.ts` | Dynamic | LLM-friendly site summary |
| `/opengraph-image` | `app/opengraph-image.tsx` | Dynamic | Generated OG image |
| `/api/contact` | `app/api/contact/route.ts` | API | Contact form → Resend |
| `/api/news` | `app/api/news/route.ts` | API | Refresh daily brief |
| `/api/cron/blog` | `app/api/cron/blog/route.ts` | API (CRON_SECRET) | Run the content pipeline |
| `/api/admin/login` | `app/api/admin/login/route.ts` | API | Admin login/logout cookie |
| `/api/admin/database` | `app/api/admin/database/route.ts` | API | Read/save/publish/delete articles |
| `/api/admin/generate-post` | `app/api/admin/generate-post/route.ts` | API | Trigger a research sweep |
| `/api/admin/toggle-autopublish` | `app/api/admin/toggle-autopublish/route.ts` | API | Flip the auto-publish setting |

404/500: `app/not-found.tsx`, `app/error.tsx`.

## 2. Content & data layers (`lib/`)

| File | Role |
|---|---|
| `lib/constants.ts` | Every page's copy, services, testimonials, contact details (single source of truth) |
| `lib/blog-db.json` | Article store: 24 posts (23 published), `settings.autoPublish`, research logs |
| `lib/db.ts` | Typed read/write of `blog-db.json` (`BlogPost`, `Database`) |
| `lib/blog.ts` | `getBlogPosts()` (published only), `getPostBySlug()` |
| `lib/daily-news.json` | Cached news items (40) for the daily brief |
| `lib/daily-news-service.ts` | Fetches/refreshes the daily brief |
| `lib/blog-generator.ts` | Legacy generator (pre-pipeline) |
| `lib/sitemap.ts` | Sitemap entry builders (pages, services, insights, daily brief) |
| `lib/seo.ts` | Metadata helpers (`buildMetadata`, canonical, OG) |
| `lib/auth.ts` | Admin cookie check |
| `lib/email.ts` | Resend wrapper |
| `lib/pipeline/*.mjs` | The daily pipeline: `ingest`, `classify`, `draft`, `qa`, `publish`, `run`, `store`, `sources`, `prompts`, `llm`, `env` |

## 3. Automation

| Piece | Where |
|---|---|
| News fetch | `scripts/fetch-news.mjs` (`npm run news`) |
| Pipeline CLI | `scripts/pipeline.mjs` (`npm run pipeline`) |
| Prebuild | `scripts/prebuild.mjs` — only ensures `daily-news.json` exists; never publishes |
| Export/patch helpers | `scripts/export-posts.ts`, `scripts/patch-db.js` |
| Cron | `vercel.json`: `/api/cron/blog?maxDrafts=2` at 03:30 UTC daily |
| Admin triggers | `/api/admin/generate-post`, `/api/admin/database` (publish), `/admin` UI |

## 4. SEO layer

- `app/layout.tsx`: base metadata, Organization/ProfessionalService JSON-LD, verification tags (Google/Bing via env), optional GA4.
- Per-page `metadata` exports on every public page (15 files include `metadata`/`generateMetadata`).
- `components/seo/JsonLd.tsx`: one `@graph` per page.
- Sitemap index + 4 section sitemaps; `robots.ts` allows AI crawlers; `llms.txt` route.
- `scripts/seo-audit.mjs`: CLI audit of published posts (title/description length, keyword coverage, slug, H2s, FAQ, updatedDate, cannibalization).

## 5. Build baseline

`npm install` and `npm run build` complete successfully (95 static pages). No regressions were introduced by the later phases; each phase re-ran `npx tsc --noEmit` and `npm run build`.

## 6. Ten highest-impact gaps (as found)

1. **No automated content QA**: the legacy generator could publish without gates; no SEO/legal/fact checks on drafts.
2. **Flat sitemap**: one sitemap for all pages, no index, no per-section `lastmod` from `updatedDate`.
3. **Weak insight metadata**: over-long titles/descriptions (26 audit errors on first run) and thin keyword coverage.
4. **No FAQ structured data coverage**: FAQPage schema existed but almost no article had structured FAQs, missing rich results and AEO answers.
5. **No AI-crawler policy or `llms.txt`**: answer engines had no explicit guidance or machine-readable summary.
6. **No keyword map**: articles risked cannibalizing each other (duplicate `primaryKeyword` check added to the audit).
7. **No verification/analytics wiring**: Search Console, Bing and GA4 could not be connected without code changes.
8. **No on-page audit tooling**: nothing measured title/description/slug/H2/FAQ quality before publishing.
9. **Publishing was manual with no index ping** on the old path: new posts weren't submitted to Google/Bing automatically.
10. **No dry-run mode**: the pipeline always wrote state, so it couldn't be rehearsed safely.

Items 1–10 have since been addressed in Phases 1–4 (gated pipeline, sitemap index, metadata rewrites, FAQ migration, `llms.txt`, AI crawler rules, keyword map, env-driven verification/GA4, `seo-audit.mjs`, publish-time index ping, `--dry-run`).
