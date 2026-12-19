# Implementation Plan (PR-sized steps)

How Phases 1–5 were delivered, in reviewable steps. This folder is not a git repository, so each step was a self-contained change verified with `npx tsc --noEmit` and `npm run build` before moving on.

| # | Step | Files | Status |
|---|---|---|---|
| 1 | Inventory and gap list | `docs/PHASE0-INVENTORY.md` | Done |
| 2 | Sitemap index + section sitemaps, `lastmod` from `updatedDate`, priorities | `app/sitemap*.xml/route.ts`, `lib/sitemap.ts` | Done |
| 3 | Metadata: canonicals, OG/Twitter per page, verification tags, optional GA4 | `app/layout.tsx`, `lib/seo.ts`, page `metadata` exports | Done |
| 4 | Structured data: one `@graph` per page (Organization/ProfessionalService, WebSite, WebPage, Breadcrumbs, Service, BlogPosting, FAQPage, WebApplication) | `components/seo/JsonLd.tsx`, pages | Done |
| 5 | AI crawler policy + `llms.txt` (newest articles first) | `app/robots.ts`, `app/llms.txt/route.ts` | Done |
| 6 | Daily pipeline: ingest → classify → brief → draft → gates → queue; publish-time index ping | `lib/pipeline/*.mjs`, `scripts/pipeline.mjs`, `app/api/cron/blog/route.ts`, `vercel.json` | Done |
| 7 | Review-first publishing: prebuild no longer publishes; `/admin` publishes with index ping | `scripts/prebuild.mjs`, `app/api/admin/database/route.ts` | Done |
| 8 | Keyword map: one primary keyword per URL | `docs/KEYWORD-MAP.md` | Done |
| 9 | On-page audit CLI (`--json`, `--strict`, `--fix`) | `scripts/seo-audit.mjs` | Done |
| 10 | Rewrite 8 over-long titles/descriptions | `lib/blog-db.json` (backup kept) | Done |
| 11 | FAQ structured data for 8 service-intent articles (inline sections migrated + 4 new NRI answers) | `lib/blog-db.json` (backup kept) | Done |
| 12 | Environment: every var documented; `RESEND_FROM_EMAIL`, `LLM_TIMEOUT_MS`, `DATABASE_URL` added | `.env.example` | Done |
| 13 | Dry-run mode (fetch + cluster, write nothing) and run-level alerting | `lib/pipeline/run.mjs`, `scripts/pipeline.mjs`, `app/api/cron/blog/route.ts` | Done |
| 14 | README pipeline/env/admin docs | `README.md` | Done |
| 15 | Playbook runbook | `docs/SEO-GEO-AEO-PLAYBOOK.md` | Done |

## What to test after each change

- `npx tsc --noEmit` and `npm run build` (must stay green, 95 pages).
- `node scripts/seo-audit.mjs` for content changes (target: 0 errors).
- Serve a build (`npx next start -p <port>`) and check the changed route: metadata in `<head>`, one JSON-LD `@graph`, sitemap entries.

## What remains

- Remaining audit warnings: 15 articles without FAQs, 13 keyword-weak descriptions, 4 weak openings, 2 short descriptions.
- Account-dependent setup: Google Business Profile, Search Console / Bing verification, IndexNow key file, Resend domain verification, LinkedIn app credentials.
- If the content store outgrows JSON: migrate `lib/blog-db.json` to `DATABASE_URL`.
