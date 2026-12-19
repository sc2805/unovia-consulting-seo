# Launch checklist

Last verified: 2026-12-19. Build gate: `npm run build` passes (95 pages), `node scripts/seo-audit.mjs --strict` exits 0 (0 errors, 0 warnings).

## What is ready in the code
- [x] Every page has unique title/description, canonical, OG/Twitter tags and one JSON-LD `@graph`
- [x] Sitemap index + 4 section sitemaps, robots.txt with AI crawler policy, llms.txt
- [x] FAQPage schema on all 23 articles
- [x] Daily pipeline (gated, review-first) with Vercel Cron and a GitHub Actions alternative
- [x] Admin review/publish flow, `CRON_SECRET` protection on the cron route

## Steps that need your accounts (do these once)
1. **Host it.** This folder is not a git repo, so first push it to GitHub:
   ```powershell
   git init; git add .; git commit -m "Unovia website"
   ```
   then create a repository and `git remote add origin <repo-url>; git push -u origin main`.
   (Check first that `.env` is gitignored; it holds your LLM key.)
2. **Import the repo in Vercel** and add the environment variables from `.env.example` in the dashboard (at minimum `NEXT_PUBLIC_SITE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `CRON_SECRET`, `CONTACT_EMAIL`, `RESEND_API_KEY`; add `LLM_*` for AI drafting).
3. **Point the domain** `unovia.in` at the deployment (Vercel → Settings → Domains; update DNS at your registrar).
4. **Search engines.** Verify the site in Google Search Console and Bing Webmaster Tools, set `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION`, then submit `https://unovia.in/sitemap.xml`.
5. **Google Business Profile.** Create/claim it with exact NAP (Unovia Consulting, Kolkata, connect@unovia.in) matching the site footer.
6. **IndexNow** (optional, fast Bing indexing): generate a key, set `BING_INDEXNOW_KEY`, host `<key>.txt` at the site root.
7. **Email** (contact form, alerts): verify the `unovia.in` domain in Resend and set `RESEND_API_KEY` / `RESEND_FROM_EMAIL`.
8. **Analytics** (optional): set `NEXT_PUBLIC_GA_ID`.
9. **LinkedIn** (optional, for cross-posting): set `LINKEDIN_ACCESS_TOKEN` / `LINKEDIN_AUTHOR_URN`.
10. **Scheduler.** Keep Vercel Cron (`vercel.json`) or GitHub Actions (`.github/workflows/daily-news.yml`), not both.

## After launch (first 2 weeks)
- Confirm the sitemap is indexed (Search Console → Sitemaps, Pages).
- Check rich results (FAQ, Article, Organization) in the Rich Results Test for 3–4 URLs.
- Review the admin queue each morning; approve or reject the daily drafts.
- Run the monthly checks in `docs/SEO-GEO-AEO-PLAYBOOK.md`.
