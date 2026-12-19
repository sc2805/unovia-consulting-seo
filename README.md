# Unovia Consulting — Website

Premium consultancy website for **Unovia Consulting** — a financial and business advisory firm (unovia.in).

🌐 **Live**: https://unovia.in

---

## ✨ Features

- **Pages**: Home, About, Services (+ detail pages), Insights (SEO articles), Daily Brief, SIP/Lumpsum calculator, Contact, Admin
- **Responsive Design**: Mobile-first, works on all screen sizes
- **Smart Logo**: Text placeholder that can be swapped to an image with one flag change
- **Contact Form**: With server-side validation and email notification via Resend
- **SEO / GEO / AEO**: Per-page metadata, canonicals, OG tags, JSON-LD schema, sitemap index, `robots.txt`, `llms.txt`
- **Content automation**: A gated daily pipeline that drafts articles from news sources into a review queue
- **Accessibility**: Proper labels, semantic markup, keyboard navigation

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| [Next.js 14](https://nextjs.org/) | React framework (App Router) |
| [Tailwind CSS](https://tailwindcss.com/) | Utility-first styling |
| [TypeScript](https://www.typescriptlang.org/) | Type safety |
| [Lucide React](https://lucide.dev/) | Icons |
| [Resend](https://resend.com/) | Email delivery |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.17+ (recommend 20 LTS)
- npm 9+

### Setup

```bash
# Clone the repository
git clone https://github.com/sc2805/unovia-consulting.git
cd unovia-consulting

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Edit .env.local with your values
# (see Environment Variables section below)

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` (local scripts) or `.env.local` (Next.js) and fill in what you have. Everything except the site URL is optional for a local build:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL (defaults to `https://unovia.in`) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Contact-form email delivery |
| `CONTACT_EMAIL` | Where contact submissions go |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | `/admin` login |
| `CRON_SECRET` | Bearer secret for `/api/cron/blog` (Vercel Cron sends it automatically) |
| `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL`, `LLM_TIMEOUT_MS` | Any OpenAI-compatible endpoint for drafting and fact-checking; without a key the pipeline uses a deterministic template writer |
| `GOOGLE_INDEXING_SA_JSON` | Google Indexing API service-account JSON (string) |
| `BING_INDEXNOW_KEY` | IndexNow key (serve `<key>.txt` from `public/`) |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Search Console / Bing Webmaster meta-tag verification |
| `NEXT_PUBLIC_GA_ID` | GA4 measurement ID |
| `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_AUTHOR_URN` | Auto-share published posts |
| `DATABASE_URL` | Reserved; the content store is still `lib/blog-db.json` |

> **Note**: The contact form works in development without Resend — submissions are logged to console.

---

## 🤖 Content pipeline & automation

Everything runs through one entry point: `lib/pipeline/run.mjs` (`runPipeline`), called by the CLI, the cron route and the admin console.

```
Sources → Ingest → Classify & score → Brief → Draft → QA gates
        → Review queue → (Publish, on approval) → Index ping → Measure
```

- **Sources** (`lib/pipeline/sources.mjs`): financial-news RSS feeds, de-duplicated by fingerprint and title similarity.
- **Gates** (`lib/pipeline/qa.mjs`): SEO, readability, length, originality, legal, GEO/AEO, and a fact gate (LLM, or a warn when no LLM is configured). A draft lands as `READY`, `DRAFT` or `FACT CHECK` in the review queue.
- **Review → publish**: drafts are never published automatically. Reviewers publish from `/admin`, which is also when the index ping (Google Indexing API, IndexNow, LinkedIn) fires.
- **Scheduling**: `vercel.json` runs `/api/cron/blog?maxDrafts=2` daily at 03:30 UTC (09:00 IST).

```bash
npm run pipeline                                  # full run (ingest + draft)
node scripts/pipeline.mjs --dry-run                # fetch + cluster, write nothing
node scripts/pipeline.mjs --ingest-only            # refresh the daily brief feed only
node scripts/pipeline.mjs --max-drafts 3           # cap drafts per run
node scripts/seo-audit.mjs                         # on-page SEO audit of published posts
node scripts/seo-audit.mjs --strict --json         # fail on warnings, machine-readable
```

**Admin flow** (`/admin`, protected by `ADMIN_USERNAME`/`ADMIN_PASSWORD`): review the queue, edit or publish drafts, toggle auto-publish, trigger a research sweep, and edit the article database.

State lives in `lib/blog-db.json` (articles + settings) and a `state/` folder (seen fingerprints, review queue, run log).

---

## 🔍 SEO / GEO / AEO

- `lib/seo.ts` builds metadata (title, description, canonical, OG, Twitter) per page.
- `components/seo/JsonLd.tsx` renders one `@graph` per page: Organization + ProfessionalService (NAP), WebSite, WebPage, BreadcrumbList, and page-specific Service / BlogPosting / FAQPage / WebApplication schema.
- `app/sitemap.xml/route.ts` is an index over `/sitemap-pages.xml`, `/sitemap-services.xml`, `/sitemap-insights.xml` and `/sitemap-daily-brief.xml` (entries from `lib/sitemap.ts`).
- `app/robots.ts` allows AI crawlers (GPTBot, PerplexityBot, ClaudeBot, Google-Extended, …) and points to the sitemap; `app/llms.txt/route.ts` serves an LLM-friendly site summary.
- Insights articles carry one primary keyword each (see `docs/KEYWORD-MAP.md`), a `updatedDate` that drives sitemap `lastmod`, and structured `faq` arrays that render both visibly and as FAQPage schema.

Operational runbook: [docs/SEO-GEO-AEO-PLAYBOOK.md](docs/SEO-GEO-AEO-PLAYBOOK.md) · Inventory & gaps: [docs/PHASE0-INVENTORY.md](docs/PHASE0-INVENTORY.md)

---

## 🖼️ Logo Replacement

The site uses a text placeholder logo by default. To replace with your logo image:

1. Drop your logo file into `/public/logo.png` (or `.svg`)
2. Open `components/ui/Logo.tsx`
3. Change `USE_IMAGE_LOGO` from `false` to `true`
4. (Optional) Update `LOGO_PATH` if your filename is different

That's it — **zero other changes needed**.

---

## 📁 Project Structure

```
├── app/
│   ├── layout.tsx              # Root layout (Navbar + Footer)
│   ├── page.tsx                # Home page
│   ├── about/page.tsx          # About page
│   ├── services/
│   │   ├── page.tsx            # Services overview
│   │   └── [slug]/page.tsx     # Individual service pages
│   ├── insights/page.tsx       # Blog/insights page
│   ├── contact/page.tsx        # Contact page
│   └── api/contact/route.ts    # Contact form API
├── components/
│   ├── layout/                 # Navbar, Footer
│   ├── ui/                     # Logo, Button, ServiceCard, SectionHeading
│   ├── sections/               # Hero, ServicesGrid, Testimonials, etc.
│   └── forms/                  # ContactForm
├── lib/
│   ├── constants.ts            # All content/data
│   └── email.ts                # Email utility
└── public/                     # Static assets (logo goes here)
```

---

## 🚢 Deployment (Vercel)

1. Push code to GitHub
2. Import repository in [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy — Vercel auto-detects Next.js

---

## 📄 License

Private — All rights reserved by Unovia Consulting.
