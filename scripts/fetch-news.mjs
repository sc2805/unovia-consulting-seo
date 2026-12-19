#!/usr/bin/env node
// Refresh the daily brief feed. Kept for compatibility; the daily pipeline
// (scripts/pipeline.mjs) does the same as its first stage and also drafts.
import { ingest } from "../lib/pipeline/ingest.mjs";
import { readJson, writeJson, PATHS } from "../lib/pipeline/store.mjs";

const seen = readJson(PATHS.seen, { fingerprints: [], titles: [] });
const { articles, errors, stats } = await ingest({
  seenFingerprints: new Set(seen.fingerprints || []),
  titleIndex: seen.titles || [],
});

const pool = [];
for (const a of articles) {
  if (!pool.find((p) => p.title === a.title)) pool.push(a);
}

writeJson(PATHS.dailyNews, {
  lastUpdated: new Date().toISOString(),
  articles: pool.slice(0, 40).map((a) => ({
    slug: a.slug,
    title: a.title,
    link: a.link,
    pubDate: a.pubDate,
    content: a.content,
    excerpt: a.excerpt,
    image: a.image,
    source: a.source,
  })),
});

writeJson(PATHS.seen, {
  fingerprints: [...new Set([...(seen.fingerprints || []), ...articles.map((a) => a.fingerprint)])].slice(-5000),
  titles: [...new Set([...(seen.titles || []), ...articles.map((a) => a.title)])].slice(-5000),
  updatedAt: new Date().toISOString(),
});

console.log(`[fetch-news] fetched ${stats.fetched} from ${stats.sources} sources, kept ${pool.length}`,
  errors.length ? `(${errors.length} source failures)` : "");

if (stats.sources > 0 && stats.sources === stats.sourceFailures) {
  console.error("[fetch-news] all sources failed");
  process.exit(1);
}
