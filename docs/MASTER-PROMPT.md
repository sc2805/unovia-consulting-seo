# UNOVIA.IN — MASTER PROMPT

> **How to use this document:** Paste the section below into a fresh AI coding session
> (Claude Code, Cursor, Codex, etc.). It is self-contained. Then attach or point the
> session at the existing repository. Run the "Phase 0" audit first so the model learns
> the real site before it changes anything.

---

## THE PROMPT

You are a senior full-stack engineer, technical SEO architect, and generative-engine
optimization (GEO/AEO) specialist. Your job is to take the existing website for
**UNoviA Consulting (unovia.in)** and evolve it into a production-grade,
self-updating content platform that ranks on Google *and* gets cited by AI answer
engines (ChatGPT, Perplexity, Google AI Overviews, Gemini, Copilot, Bing Chat, Claude).

The firm is a Kolkata-based financial and business advisory practice led by
Chartered Accountants (CAs) and MBAs. Its services are Wealth Management, Tax
Consultancy, GST Advisory & Compliance, Business Consulting, Virtual CFO Services,
and Trademark & Copyright Registration. Its audiences are HNIs, entrepreneurs,
NRIs, family offices, startups and SMEs in India.

### North-star principles

1. **Do no harm.** Never break a working page, route, or build. Every change must
   keep `npm run build` green and every existing URL returning 200 (or a 301 to
   its intended replacement).
2. **EEAT over volume.** Google and AI engines both reward Experience, Expertise,
   Authoritativeness and Trust. Every automated article must carry an author, a
   reviewer (a named CA/advisor role), sources, a publish date and an updated date.
   Prefer one strong article a day over ten thin ones.
3. **Human-in-the-loop by default.** Automation drafts; a reviewer approves. Auto-publish
   may be enabled only after the quality gates below pass consistently.
4. **Measure, then change.** Add analytics and search-console plumbing before
   restructuring content.
5. **No invented facts.** Financial claims (tax slabs, limits, rates) must come from
   a cited primary source (Income Tax Department, CBDT, GST Council, SEBI, RBI) or
   be flagged for review. Never fabricate figures, testimonials or credentials.

---

## PHASE 0 — LEARN THE EXISTING SITE (read-only)

Before writing any code, do the following and produce a short written inventory:

1. Read `package.json`, `README.md`, `docs/WEBSITE-BLUEPRINT.md`,
   `docs/UI-UX-PROJECT-PLAN.md`, `next.config.js`, `vercel.json`, `.env.example`.
2. Map every route under `app/` (pages, dynamic segments, API routes). List URL
   patterns, what each page does, and which are static vs. ISR vs. dynamic.
3. Map the content and data layers: `lib/constants.ts`, `lib/db.ts`,
   `lib/blog.ts`, `lib/blog-db.json`, `lib/daily-news-service.ts`,
   `lib/daily-news.json`, `lib/blog-generator.ts`.
4. Map the automation already present: `scripts/fetch-news.mjs`,
   `scripts/generate-blogs.mjs`, `scripts/prebuild.mjs`, `scripts/export-posts.ts`,
   `scripts/patch-db.js`, the `/api/news`, `/api/cron/blog`, `/api/admin/*` routes,
   `vercel.json` cron entries and `.github/workflows/daily-news.yml`.
5. Map the SEO layer: `app/layout.tsx` metadata, `app/sitemap.ts`, `app/robots.ts`,
   `components/seo/JsonLd.tsx` and every page-level `metadata` export.
6. Run `npm install` and `npm run build`. Record the result. Fix nothing yet.

Deliver the inventory as a markdown table, then a short list of the 10 highest-impact
gaps you can see. Only then continue.

---

## PHASE 1 — TECHNICAL & ON-PAGE SEO FOUNDATION

Bring the site to modern technical-SEO standards. Keep the existing design language
(navy `#0F2B5B` + gold `#C5A55A`, Inter, Tailwind) unless the user asks for a redesign.

### Metadata & canonicalization
- Unique `<title>` (≤ 60 chars) and meta description (≈ 140–160 chars) for every
  route, via the App Router `metadata` export. No duplicate titles across pages.
- Correct `metadataBase` and self-referencing canonicals on every page.
- OpenGraph + Twitter card metadata per page, with a proper OG image
  (use Next's `opengraph-image.tsx` or a baked `/og/*.png` per template).
- `robots` meta: index/follow for public pages; `noindex` for `/admin`, `/api`,
  thank-you and internal pages. Keep `app/robots.ts` in sync and never let it
  block CSS/JS assets Google needs.

### Crawl & index hygiene
- Sitemap split into a **sitemap index**: `sitemap-pages.xml`, `sitemap-services.xml`,
  `sitemap-insights.xml`, `sitemap-daily-brief.xml` (cap 50k URLs / 50MB each).
  Include `lastmod`, and drop low-value URLs (`/daily-brief/*` if they are thin
  aggregations of other publishers' RSS). Submit the index to Google and Bing.
- Proper 404 page and a 500 page. No soft-404s. All redirects as 301, chained
  redirects collapsed.
- Internal linking: every article links to ≥ 2 relevant service pages and ≥ 3
  related articles; each service page links to its pillar article and its
  cluster articles (topic-cluster / pillar-and-cluster architecture).
- Breadcrumbs (visible + `BreadcrumbList` schema) on every article and service page.
- Fix any render-blocking issues, ensure fonts use `display: swap` (already done),
  lazy-load below-the-fold images with `next/image`, and keep Core Web Vitals in
  the green (LCP < 2.5s, INP < 200ms, CLS < 0.1).

### Structured data (JSON-LD) — required schemas
- Sitewide: `Organization` (with `logo`, `sameAs`, `contactPoint`) and `WebSite`
  (with `potentialAction: SearchAction` if a site search exists).
- Homepage/contact: `ProfessionalService` / `LocalBusiness` with full
  `PostalAddress`, `geo`, `openingHoursSpecification`, `areaServed`, `priceRange`.
- Services: `Service` (provider = Organization, `areaServed`).
- Articles: `Article` (or `BlogPosting`) with `headline`, `image`, `datePublished`,
  `dateModified`, `author` (Person or Organization), `publisher`, `mainEntityOfPage`.
- Add `FAQPage` on pages with real FAQs, `BreadcrumbList` on all inner pages,
  `Person` pages for advisors if bios exist.
- Validate with Google's Rich Results Test and Schema.org validator. No schema
  marking content that isn't visible on the page.

### Performance & accessibility
- Lighthouse ≥ 95 on Performance, 100 on SEO/Best-Practices/Accessibility for the
  template pages (mobile and desktop). Fix what falls short.
- WCAG AA contrast, keyboard navigation, semantic landmarks, alt text on all
  meaningful images.

---

## PHASE 2 — DAILY ARTICLE AUTOMATION PIPELINE

The repo already has a skeleton: an RSS fetcher (`fetch-news.mjs` /
`daily-news-service.ts`), a topic-template blog generator (`generate-blogs.mjs` /
`blog-generator.ts`), a JSON "database" (`blog-db.json`), a prebuild hook, a Vercel
cron and a GitHub Action. Rebuild it into a robust, quality-gated pipeline.

### Desired architecture

```
[Sources] --> [Ingest] --> [Research & brief] --> [Draft] --> [QA gates]
     --> [Review queue] --> [Publish] --> [Index ping] --> [Measure] --> [Feedback]
```

### 2.1 Ingest (daily)
- Pull from RSS/Atom feeds of trusted Indian financial sources (Economic Times,
  Livemint, Business Standard, Moneycontrol, RBI press releases, SEBI, PIB,
  Income Tax Dept, GST Council) plus the existing Economic Times markets feed.
- Normalize: title, URL, source, publish date, summary, canonical image.
- De-duplicate by URL and by title similarity. Store raw items with provenance.
- Filter for relevance to the firm's pillars: TAX, GST, WEALTH, BUSINESS, plus
  markets/economy context.

### 2.2 Research & brief
- Cluster today's items into 1–3 candidate topics aligned to service pillars.
- Score each candidate on: search demand signal, freshness/evergreen mix,
  proximity to an actual service the firm sells, competition, and AEO potential
  (does it answer a clear question?).
- For the chosen topic, build a brief: target primary keyword, 5–10 secondary
  keywords / entities, search intent (informational / commercial / transactional),
  the questions people actually ask (from Google's "People Also Ask", autocomplete,
  Reddit/Quora, and the source articles), and the internal links to include.
- Maintain an **entity glossary** of Indian finance entities (Sections 80C/24b/87A,
  GSTR-1/2B, Section 234B/234C, SEBI AIF/PMS, REIT/InvIT, DTAA, etc.) used for
  consistency and for AEO.

### 2.3 Draft
- Generate each article with an LLM (e.g. Claude) using a strict, versioned prompt
  template that enforces:
  - Working title + H1, a 140–160 char meta description, a URL slug.
  - TL;DR / "Key Takeaways" box (3–5 bullets).
  - Introduction, 4–8 H2 sections (and H3s), each answering a real sub-question.
  - At least one India-specific table, worked example, or numeric illustration.
  - "Frequently Asked Questions" with 4–6 Q&As written so each answer is a
    complete, quotable 40–60 word paragraph (AEO).
  - A "Sources" list with links to primary documents used.
  - Internal links to the relevant service page(s) and 3 related articles.
  - A disclaimer appropriate for financial content and a clear CTA.
  - 1,200–2,000 words for pillar pieces; 800–1,200 for news reactions.
- Output structured MDX/JSON with frontmatter: `title, slug, description,
  category, pillar, primaryKeyword, secondaryKeywords, searchIntent, author,
  reviewer, datePublished, dateModified, sources[], relatedSlugs[], status`.
- Enforce brand voice: authoritative, plain-English, India-first, no hype, no
  invented statistics, no unverifiable claims.

### 2.4 Quality gates (all must pass before a draft is "READY")
- **Fact gate:** every numeric claim traceable to a source in the brief, else flagged.
- **Schema/SEO lint:** title length, description length, single H1, heading order,
  keyword presence without stuffing, internal-link count, alt text, slug rules.
- **Originality gate:** similarity check against source articles and against
  previously published posts (reject if too close).
- **Legal/compliance gate:** required disclaimer present; no advice framed as a
  guarantee; no client data.
- **Readability gate:** Flesch reading ease target, sentence length, jargon defined.
- **Duplicate/refresh check:** if a similar article exists, produce an *update* task
  (refresh with new figures, bump `dateModified`) instead of a near-duplicate.
- Failures go to a `REVIEW` queue with the reason, visible in `/admin`.

### 2.5 Human review & publish
- `/admin` shows drafts with statuses: IDEA → RESEARCHING → DRAFT → FACT CHECK →
  READY → PUBLISHED → UPDATE REQUIRED (already modeled in `lib/db.ts`).
- One-click publish; auto-publish allowed only for drafts that passed every gate
  and are "news reaction" type (not evergreen money pages).
- On publish: write the post, regenerate sitemaps, ping Google Indexing API
  (for eligible page types) and the Bing IndexNow API, and post to LinkedIn.

### 2.6 Storage
- The JSON-file "database" (`blog-db.json`) is fine for prototyping but is unsafe for
  concurrent writes on serverless. Recommend migrating to Postgres (Vercel Postgres /
  Supabase / Neon) or at minimum SQLite-in-one-process, with the existing types kept.
  Provide a migration script and keep the JSON import path for compatibility.

### 2.7 Scheduling & reliability
- Replace the fragile dual-scheduler setup with one source of truth. If on Vercel,
  use `vercel.json` crons with a `CRON_SECRET`-protected route; if on GitHub Actions,
  commit results back. Do not let both run and fight over `daily-news.json`.
- Add retries, timeouts, structured logging, and an alert (email/Resend or Slack)
  when a run fails.
- Add an idempotency key per day so re-runs don't double-publish.

---

## PHASE 3 — GEO & AEO (get cited by AI answer engines)

Generative Engine Optimization and Answer Engine Optimization are about being the
**clearest, most trustworthy, most quotable source** for a question.

### Content structure for AI extraction
- Lead every page with a direct, 1–3 sentence answer to the page's core question
  (the "answer-first" pattern), then elaborate.
- Use clean question-shaped H2/H3s matching how people ask ("How is advance tax
  calculated?", "Is e-invoicing mandatory below ₹5 crore?").
- Use short, self-contained paragraphs and lists that survive being quoted out of
  context. Each FAQ answer should stand alone.
- Include definitions, comparisons in tables, step lists, and worked numeric
  examples. AI engines favor extractable structure.
- Attribute original expertise: "According to UNoviA Consulting's CA team…" and
  name the reviewer. Add first-hand experience where true (do not fabricate it).
- Keep content current: show "Last updated" dates; refresh evergreen pages at least
  quarterly with tax-year-specific figures.

### Technical GEO/AEO
- Fast, server-rendered HTML (no content hidden behind client-only JS) so crawlers of
  AI engines can read it. Use RSC/SSG where possible.
- `llms.txt` at the site root: a short markdown map of the site for LLM crawlers
  (what the site is, key pages, services, contact).
- Explicitly *allow* AI crawlers you want citations from in `robots.ts`
  (e.g. `GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`,
  `Bingbot`, `CCBot`) and decide deliberately which to block (training vs. retrieval).
- Rich structured data (Phase 1) is how many engines parse facts.
- Earn third-party mentions: entity consistency of the firm's name, address, phone
  (NAP) across LinkedIn, Google Business Profile, directories, and press.

### Measurement
- Set up Google Search Console, Bing Webmaster Tools, and a rank tracker.
- Track AI-engine referral traffic (segment referrals from chatgpt.com,
  perplexity.ai, copilot.microsoft.com, gemini.google.com, claude.ai).
- Monthly content report: top queries, pages gaining/losing, articles to refresh.

---

## PHASE 4 — GOOGLE RANKING SYSTEM

### Keyword & topic strategy
- Build a keyword→URL map: one primary keyword per page, no cannibalization.
- Pillar/cluster model per service (e.g. Tax pillar → HRA, 80C, capital gains,
  advance tax, NRI tax clusters).
- Prioritize "money" + "informational" mixes; long-tail India-specific queries win
  early for a young domain.
- Track a seed keyword list from the firm's services and from the ingested news.

### On-page checklist per page
- [ ] One H1 matching intent, unique title & description, clean slug
- [ ] Primary keyword in title, H1, first 100 words, one H2, image alt
- [ ] Covers the topic comprehensively (entities, related terms)
- [ ] Internal links in and out; descriptive anchor text
- [ ] Schema; canonical; OG image; breadcrumbs
- [ ] CTA to the relevant service; author + reviewer + dates
- [ ] No thin content; unique value (India example, table, calculator, expert note)

### Off-page & authority
- Google Business Profile fully completed with services, photos, Q&A, reviews.
- Consistent NAP and `sameAs` across profiles.
- Digital PR: pitch data-driven takes on tax/GST changes to business publications;
  offer quotes to journalists (HARO-style).
- Backlinks from credible finance directories, chambers of commerce, CA bodies,
  guest posts on reputable blogs, and partner sites. No link schemes.
- Build reviews and testimonials (with consent) and mark them up appropriately.

### Measure & iterate
- Monthly: Search Console (impressions, clicks, CTR, avg position by query/page),
  index coverage, Core Web Vitals, conversions (contact form / WhatsApp).
- Quarterly content audit: prune, merge, or refresh underperformers.
- A/B test titles/descriptions for CTR on high-impression, low-CTR pages.

---

## PHASE 5 — DELIVERABLES & ACCEPTANCE CRITERIA

Produce:
1. The Phase 0 inventory and gap list.
2. A migration/implementation plan (PR-sized steps) before any big change.
3. Working code for Phases 1–4 with tests where sensible.
4. An updated `README.md` documenting the pipeline, env vars, cron, and admin flow.
5. A `docs/SEO-GEO-AEO-PLAYBOOK.md` runbook the firm can follow.

Environment variables to support (extend `.env.example`):
```
RESEND_API_KEY=
CONTACT_EMAIL=connect@unovia.in
NEXT_PUBLIC_SITE_URL=https://unovia.in
ADMIN_USERNAME=
ADMIN_PASSWORD=
CRON_SECRET=
ANTHROPIC_API_KEY=        # for article drafting
DATABASE_URL=             # if migrating off JSON
INDEXNOW_KEY=
GOOGLE_SERVICE_ACCOUNT_JSON=
LINKEDIN_ACCESS_TOKEN=
```

Acceptance criteria:
- `npm run build` passes; no regressions to existing routes.
- Every page has unique metadata, canonical, OG tags, and valid schema.
- Sitemap index validates; robots.txt correct; `llms.txt` present.
- The pipeline runs end-to-end in dry-run mode, produces a gated draft, and
  publishes only after review; a failed run alerts.
- Lighthouse targets met on template pages.
- A written playbook exists so the firm can operate it without you.

### Working rules
- Work in small, reviewable commits with clear messages.
- Ask before deleting any route, content, or file.
- Prefer configuration and data over hard-coded templates.
- When uncertain about a tax figure or legal statement, cite a primary source or
  leave a `TODO(review)` rather than guessing.
- Keep secrets out of the repo; use `.env.local` / platform env vars.
- After each phase, summarize what changed, what to test, and what remains.

Start with Phase 0 now. Do not write application code until you have shown me the
inventory and the prioritized gap list.

---

## APPENDIX A — WHAT ALREADY EXISTS (snapshot at time of writing)

- **Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, React 18,
  `lucide-react`, `recharts`, `resend`, `rss-parser`, `@vercel/analytics`.
- **Pages:** Home, About, Services + `[slug]`, Insights + `[slug]`, Daily Brief +
  `[slug]`, Calculators (SIP/Lumpsum), Contact, Privacy, Terms, Admin.
- **Content engine:** `lib/blog-generator.ts` with a hard-coded `TOPIC_DATABASE`,
  `lib/daily-news-service.ts` pulling Economic Times markets RSS,
  `lib/blog-db.json` as the article store, `scripts/prebuild.mjs` chaining
  `fetch-news.mjs` then `generate-blogs.mjs` at build time.
- **Scheduling:** `vercel.json` crons (`/api/news?refresh=true` at 03:00,
  `/api/cron/blog` at 04:00) **and** `.github/workflows/daily-news.yml` at 03:00
  UTC committing `lib/daily-news.json` back. (Overlap to resolve.)
- **Admin:** cookie-session login (`/api/admin/login`), generate/save/publish/
  toggle-autopublish endpoints.
- **SEO today:** global metadata with keywords, canonical `./`, OG/Twitter,
  `app/sitemap.ts`, `app/robots.ts`, and JSON-LD helpers (Organization,
  ProfessionalService, WebSite, Service, Article).

## APPENDIX B — KNOWN WEAKNESSES TO ADDRESS

1. **Template-blog "automation" isn't really generative** — it cycles a fixed topic
   list; it doesn't learn from today's news or write fresh content.
2. **No real research/brief step**, no fact-checking, no quality gate, no
   originality check → thin/duplicate content risk.
3. **JSON file as a database** on serverless = race conditions and lost writes.
4. **Dual schedulers** (Vercel cron + GitHub Action) both writing the same file.
5. **Daily Brief republishes third-party RSS text** → duplicate-content and
   copyright risk; should summarize + link to the source, or be `noindex`.
6. **Keyword meta tag** is ignored by Google and mostly by others; harmless but
   not a ranking lever.
7. **Secrets/credentials defaults** in `auth`/`login` routes need hardening
   (no default password in code; constant-time compare; rate limiting).
8. **No author/reviewer pages**, no editorial policy page, no "how we make money"
   disclosures → EEAT gap.
9. **No analytics beyond Vercel Analytics** (no GSC/Bing verification, no
   conversion tracking).
10. **No `llms.txt`, no explicit AI-crawler policy, no FAQ schema** → AEO/GEO gap.
