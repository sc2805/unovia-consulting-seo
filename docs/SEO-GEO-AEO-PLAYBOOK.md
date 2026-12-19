# SEO / GEO / AEO Playbook

Operational runbook for keeping unovia.in ranking in Google **and** getting cited by AI answer engines (ChatGPT, Perplexity, Claude, Gemini, Copilot). Written so the firm can run it without a developer in the room.

---

## 1. Weekly routine (≈30 minutes)

1. **Audit the content**
   ```bash
   node scripts/seo-audit.mjs
   ```
   Fix every *error* (they block quality) and batch the warnings (see §4).
2. **Check Search Console** → Performance: pages losing position, queries you now rank 11–20 for. Those are the next refresh targets.
3. **Check the review queue** at `/admin`: drafts marked `READY` can be published after a read; `FACT CHECK` drafts need a human verifying numbers against the cited sources.
4. **Submit the sitemap** if you added routes: Search Console → Sitemaps → `https://unovia.in/sitemap.xml` (it is an index; the four child sitemaps are picked up automatically).

## 2. Publishing an article

1. The daily pipeline (03:30 UTC) drafts from the news feed into the review queue. Run it by hand with `npm run pipeline`, or preview with `node scripts/pipeline.mjs --dry-run`.
2. Open `/admin`, read the draft, and check:
   - one clear **primary keyword** that is not already used by another URL (the audit flags duplicates),
   - an **answer-first** opening paragraph (the direct answer in the first 2–3 sentences),
   - at least 3 `##` headings, internal links, sources,
   - the FAQ block (3–5 real questions people type).
3. Publish. This sets `publicationDate`, updates the sitemap `lastmod` and pings Google Indexing API / IndexNow / LinkedIn (when configured).
4. Watch Search Console for the URL 24–72 hours later.

## 3. Writing for GEO/AEO (being cited by AI)

- **Answer first, explain after.** Each H2 should be followed by a one-sentence answer before the detail.
- **Use concrete facts**: numbers, thresholds, sections, limits (e.g. "Section 80C: ₹1.5 lakh"). Cite a primary source (incometax.gov.in, gst.gov.in, RBI, SEBI).
- **Structure for extraction**: short paragraphs, tables for comparisons, lists for steps, Q&A for FAQs.
- **Keep entities consistent**: same company name, address and phone everywhere (footer, contact, schema) so models can attribute the answer to you.
- **Do not** stuff keywords, hide text, or mass-generate near-duplicate pages; both Google and answer engines filter them.

## 4. Fixing audit warnings

Run `node scripts/seo-audit.mjs --json` and group by message. Current state: 0 errors, 34 warnings (15 "no FAQ", 13 keyword weak in description, 4 weak in the opening, 2 short descriptions).

| Warning | Fix |
|---|---|
| `description N chars (<120 …)` | Lengthen to 120–160 characters with a specific detail. |
| `primary keyword underrepresented in description` | Put the keyword (or its main terms) in the meta description. |
| `primary keyword underrepresented in first 100 words` | State the keyword in the opening paragraph. |
| `no FAQ` | Add 3–5 `faq: [{ q, a }]` pairs people actually search ("How much is…?", "Is … taxable?"). |
| `few H2 sections` | Split content into at least 3 `##` sections. |
| `no updated date` | Set `updatedDate` when you touch the article. |
| `duplicate primary keyword` | Two URLs share a keyword: merge them or re-target one (see `docs/KEYWORD-MAP.md`). |

Never mass-rewrite titles mechanically; read each one (`--fix` only trims at word boundaries).

## 5. Monthly checks

- **Rich results**: Search Console → Enhancements (FAQ, Article, Breadcrumbs) for errors.
- **Core Web Vitals**: PageSpeed Insights on `/`, one service page and one article. Targets: LCP < 2.5 s, INP < 200 ms, CLS < 0.1.
- **Indexing**: Search Console → Pages. Investigate "Crawled – currently not indexed" and "Discovered – currently not indexed".
- **AI visibility**: ask ChatGPT/Perplexity/Claude the core questions ("best virtual CFO services Kolkata", "how is NRI property sale taxed") and note whether you are cited. Improve the pages that should be answering.
- **Backlinks**: note new referring domains (Search Console → Links). Earn them with original data, not purchased links.
- **Content decay**: any article with falling impressions → refresh facts, update `updatedDate`, re-ping.

## 6. Google Business Profile (do once, keep current)

1. Claim/verify the GBP listing for Unovia Consulting with the **exact** NAP used in the site footer and schema.
2. Choose the closest primary category (e.g. "Financial consultant") plus relevant secondaries.
3. Add services, hours, photos, and the website `https://unovia.in`.
4. Post updates monthly and reply to reviews; local pack rankings depend on it.

## 7. Search engine setup (one-time)

| Engine | Step | Env var |
|---|---|---|
| Google | Search Console → verify (HTML tag) | `GOOGLE_SITE_VERIFICATION` |
| Bing | Webmaster Tools → verify (meta tag) | `BING_SITE_VERIFICATION` |
| Google | Indexing API: service account with Owner access in GSC | `GOOGLE_INDEXING_SA_JSON` |
| Bing | IndexNow key; serve `<key>.txt` from `public/` | `BING_INDEXNOW_KEY` |
| Google | Analytics 4 property | `NEXT_PUBLIC_GA_ID` |

After setting the env vars, redeploy. The meta tags only render when the values are present.

## 8. Don'ts

- Don't delete or rename a URL without a redirect (add it in `next.config.js`).
- Don't publish unverified tax figures; cite the source or mark `TODO(review)`.
- Don't let two articles target one keyword.
- Don't commit secrets: keys live in `.env` (gitignored) or the hosting dashboard.

## 9. Reference

- Keyword ownership: `docs/KEYWORD-MAP.md`
- Site inventory and gaps: `docs/PHASE0-INVENTORY.md`
- Master spec: `docs/MASTER-PROMPT.md`
