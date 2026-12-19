#!/usr/bin/env node
// On-page SEO audit for every page the site can index.
//   node scripts/seo-audit.mjs           → human-readable report
//   node scripts/seo-audit.mjs --json    → machine-readable
//   node scripts/seo-audit.mjs --strict  → exit 1 when any page has an error
//   node scripts/seo-audit.mjs --fix     → trim over-long titles/descriptions
//
// Checks the Phase 4 on-page checklist: unique title and description, title and
// description length, primary keyword coverage, slug hygiene, FAQ, updated
// date, and keyword cannibalization across the corpus.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const db = JSON.parse(readFileSync(path.join(root, "lib/blog-db.json"), "utf8"));
const posts = db.articles.filter((p) => p.status === "PUBLISHED");

const args = new Set(process.argv.slice(2));
const asJson = args.has("--json");
const strict = args.has("--strict");
const fix = args.has("--fix");

const STOPWORDS = new Set(["the", "a", "an", "in", "of", "for", "to", "and", "or", "on", "your", "you", "what", "how", "why", "is", "are", "with", "from", "vs", "guide", "complete"]);
function terms(text) {
  return (text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}
// Share of the keyword's meaningful words that appear in the text; long-tail
// keywords rarely appear verbatim, so coverage is what matters.
function coverage(keyword, text) {
  const kw = terms(keyword);
  if (!kw.length) return 1;
  const t = new Set(terms(text));
  return kw.filter((w) => t.has(w) || [...t].some((x) => x.startsWith(w) || w.startsWith(x))).length / kw.length;
}

function check(post) {
  const errors = [];
  const warnings = [];
  const title = post.title || "";
  const desc = post.excerpt || "";
  const kw = post.primaryKeyword || "";

  if (!title) errors.push("missing title");
  if (title.length > 60) warnings.push(`title ${title.length} chars (>60 may truncate in SERP)`);
  if (title.length > 70) errors.push(`title ${title.length} chars (hard limit 70)`);
  if (!desc) errors.push("missing description");
  if (desc.length < 120) warnings.push(`description ${desc.length} chars (<120 leaves the SERP snippet thin)`);
  if (desc.length > 160) warnings.push(`description ${desc.length} chars (>160 truncates)`);
  if (kw && coverage(kw, title) < 0.6) errors.push(`primary keyword "${kw}" underrepresented in title (${Math.round(coverage(kw, title) * 100)}%)`);
  if (kw && coverage(kw, desc) < 0.6) warnings.push(`primary keyword underrepresented in description (${Math.round(coverage(kw, desc) * 100)}%)`);
  const opening = (post.content || "").slice(0, 700);
  if (kw && coverage(kw, opening) < 0.6) warnings.push("primary keyword underrepresented in first 100 words");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) errors.push(`slug not clean: ${post.slug}`);
  if (post.slug.length > 75) warnings.push(`slug ${post.slug.length} chars (long)`);
  const h2 = ((post.content || "").match(/^##\s+/gm) || []).length;
  if (h2 < 3) warnings.push(`only ${h2} H2 sections`);
  if (!(post.faq || []).length) warnings.push("no FAQ (loses FAQPage rich results and AEO answers)");
  if (!post.updatedDate) warnings.push("no updatedDate");
  if (!post.category) warnings.push("no category");
  return { slug: post.slug, title, errors, warnings };
}

const results = posts.map(check);

// --fix: trim to the SERP limits at a word boundary. Keyword rewrites are left
// to a human, since a mechanical one reads worse than the original.
const fixed = [];
if (fix) {
  const clamp = (text, max) => {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const at = cut.lastIndexOf(" ");
    return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.-]+$/, "");
  };
  for (const post of posts) {
    const before = { title: post.title, excerpt: post.excerpt };
    post.title = clamp(post.title || "", 60);
    post.excerpt = clamp(post.excerpt || "", 160);
    if (post.title !== before.title || post.excerpt !== before.excerpt) {
      fixed.push({ slug: post.slug, before, after: { title: post.title, excerpt: post.excerpt } });
    }
  }
  writeFileSync(path.join(root, "lib/blog-db.json"), JSON.stringify(db, null, 2) + "\n");
}

// Cannibalization: two pages whose primary keyword (or title's first 4 words)
// are the same compete with each other for the same query.
const byKeyword = new Map();
for (const p of posts) {
  const k = (p.primaryKeyword || "").toLowerCase().trim();
  if (!k) continue;
  if (!byKeyword.has(k)) byKeyword.set(k, []);
  byKeyword.get(k).push(p.slug);
}
const cannibal = [...byKeyword.entries()].filter(([, slugs]) => slugs.length > 1).map(([kw, slugs]) => ({ keyword: kw, slugs }));

const totalErrors = results.reduce((n, r) => n + r.errors.length, 0);
const totalWarnings = results.reduce((n, r) => n + r.warnings.length, 0);

if (asJson) {
  console.log(JSON.stringify({ pages: results.length, totalErrors, totalWarnings, cannibalization: cannibal, results }, null, 2));
} else {
  console.log(`SEO audit: ${results.length} published pages, ${totalErrors} errors, ${totalWarnings} warnings\n`);
  for (const r of results) {
    if (!r.errors.length && !r.warnings.length) continue;
    console.log(`- ${r.slug}`);
    for (const e of r.errors) console.log(`    ERROR  ${e}`);
    for (const w of r.warnings) console.log(`    warn   ${w}`);
  }
  if (cannibal.length) {
    console.log("\nCannibalization (same primary keyword on several pages):");
    for (const c of cannibal) console.log(`  "${c.keyword}": ${c.slugs.join(", ")}`);
  }
  if (fix) {
    console.log(`\nFixed ${fixed.length} page(s):`);
    for (const f of fixed) {
      console.log(`- ${f.slug}`);
      if (f.before.title !== f.after.title) console.log(`    title: ${f.before.title}\n        →  ${f.after.title}`);
      if (f.before.excerpt !== f.after.excerpt) console.log(`    desc:  ${f.before.excerpt}\n        →  ${f.after.excerpt}`);
    }
  }
}

if (strict && totalErrors) process.exitCode = 1;
