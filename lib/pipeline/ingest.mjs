// Ingest: fetch every enabled source, normalize items, attach provenance,
// and dedupe by canonical URL and by title similarity.
import Parser from "rss-parser";
import crypto from "node:crypto";
import { enabledSources } from "./sources.mjs";

// Several Indian news and government servers reject non-browser agents.
const FEED_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  Accept: "application/rss+xml, application/xml, text/xml, */*",
};

const parser = new Parser({
  timeout: 15000,
  headers: FEED_HEADERS,
});

const STOPWORDS = new Set(
  "a an the of to in on for and or with by from at as is are was were be been this that these those its it your you our we how what why when who new".split(" "),
);

/** Lowercase, strip tracking params and fragments. */
export function canonicalUrl(raw) {
  try {
    const u = new URL(raw);
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|ref|fbclid|gclid|mc_|campaign)/i.test(key)) u.searchParams.delete(key);
    }
    u.hostname = u.hostname.replace(/^www\./, "");
    return u.toString().replace(/\/$/, "");
  } catch {
    return String(raw || "").trim();
  }
}

export function stripHtml(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function createSlug(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80) || "article";
}

function titleTokens(title) {
  return new Set(
    String(title || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w)),
  );
}

/** Jaccard similarity of significant title tokens, 0..1. */
export function titleSimilarity(a, b) {
  const A = titleTokens(a);
  const B = titleTokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

function extractImage(item, content) {
  const fromEnclosure = item.enclosure?.url || item.enclosure?.link;
  if (fromEnclosure) return fromEnclosure;
  const media = item["media:content"]?.$?.url || item["media:thumbnail"]?.$?.url;
  if (media) return media;
  const m = String(content || "").match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? m[1] : "";
}

export function fingerprint(article) {
  const basis = `${canonicalUrl(article.link)}|${String(article.title || "").toLowerCase().trim()}`;
  return crypto.createHash("sha256").update(basis).digest("hex").slice(0, 16);
}

/** Escape bare "&" (and stray control chars) so a sloppy feed still parses. */
export function sanitizeXml(xml) {
  return String(xml || "")
    .replace(/&(?!(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);)/g, "&amp;")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

async function parseFeed(url) {
  try {
    return await parser.parseURL(url);
  } catch (firstErr) {
    // Some government feeds ship invalid XML; retry once with it repaired.
    const res = await fetch(url, {
      headers: FEED_HEADERS,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw firstErr;
    const xml = sanitizeXml(await res.text());
    return parser.parseString(xml);
  }
}

async function fetchSource(source) {
  const fetchedAt = new Date().toISOString();
  try {
    const feed = await parseFeed(source.url);
    const items = (feed.items || []).slice(0, 25).map((item) => {
      const link = item.link || item.guid || "";
      const rawContent = item.content || item["content:encoded"] || item.contentSnippet || item.summary || "";
      const content = stripHtml(rawContent);
      const title = stripHtml(item.title || "");
      return {
        title,
        link,
        canonicalUrl: canonicalUrl(link),
        pubDate: item.isoDate || item.pubDate || fetchedAt,
        content,
        excerpt: content.slice(0, 240),
        image: extractImage(item, rawContent),
        slug: createSlug(title),
        // provenance
        sourceId: source.id,
        source: source.name,
        sourceUrl: source.url,
        fetchedAt,
        pillarHint: source.pillar,
      };
    });
    return { source, ok: true, items };
  } catch (err) {
    return { source, ok: false, error: String(err?.message || err), items: [] };
  }
}

/**
 * Fetch all sources in parallel (bounded), then dedupe.
 * seenFingerprints: Set of fingerprints from previous runs.
 * Returns { articles, errors, stats }.
 */
export async function ingest({ seenFingerprints = new Set(), titleIndex = [], similarityThreshold = 0.7 } = {}) {
  const sources = enabledSources();
  const results = [];
  const batch = 4;
  for (let i = 0; i < sources.length; i += batch) {
    results.push(...(await Promise.all(sources.slice(i, i + batch).map(fetchSource))));
  }

  const errors = results.filter((r) => !r.ok).map((r) => ({ sourceId: r.source.id, error: r.error }));
  const raw = results.flatMap((r) => r.items).filter((a) => a.title && a.link);

  const kept = [];
  const byUrl = new Set();
  const seenFp = new Set(seenFingerprints);
  const titles = [...titleIndex];
  let dupUrl = 0;
  let dupTitle = 0;
  let dupSeen = 0;

  for (const a of raw) {
    const fp = fingerprint(a);
    if (seenFp.has(fp) || byUrl.has(a.canonicalUrl)) {
      dupUrl++;
      continue;
    }
    const nearDup = titles.find((t) => titleSimilarity(t, a.title) >= similarityThreshold);
    if (nearDup) {
      dupTitle++;
      continue;
    }
    byUrl.add(a.canonicalUrl);
    seenFp.add(fp);
    titles.push(a.title);
    kept.push({ ...a, fingerprint: fp });
  }
  // items dropped because a previous run already had them
  dupSeen = raw.length - kept.length - dupUrl - dupTitle;

  kept.sort((x, y) => new Date(y.pubDate) - new Date(x.pubDate));
  return {
    articles: kept,
    errors,
    stats: {
      sources: sources.length,
      sourceFailures: errors.length,
      fetched: raw.length,
      kept: kept.length,
      duplicatesByUrlOrSeen: dupUrl,
      duplicatesByTitle: dupTitle,
      duplicatesBySeen: Math.max(0, dupSeen),
      observed: seenFp.size,
    },
  };
}
