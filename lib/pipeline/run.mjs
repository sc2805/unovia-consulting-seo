// The daily pipeline runner: the single entry point every scheduler calls.
//
//   Sources -> Ingest -> Classify & score -> Brief -> Draft -> QA gates
//          -> Review queue -> (Publish, on approval) -> Index ping -> Measure
//
// Usage (CLI):
//   node scripts/pipeline.mjs                   # full run
//   node scripts/pipeline.mjs --ingest-only     # refresh the daily brief feed
//   node scripts/pipeline.mjs --max-drafts 3    # cap drafts per run
//   node scripts/pipeline.mjs --dry-run         # fetch + cluster, but write nothing
//
// Every run is idempotent per IST day: state/db records carry the run key, and
// a second run on the same day tops up rather than duplicating.

import { ingest, titleSimilarity, fingerprint } from "./ingest.mjs";
import { clusterTopics, buildBrief, classifyPillar } from "./classify.mjs";
import { readJson, writeJson, PATHS, todayKey, hash, createLogger, recordRun } from "./store.mjs";
import { writeDraft } from "./draft.mjs";
import { runGates } from "./qa.mjs";

const MAX_DRAFTS_DEFAULT = 2;
const SEEN_CAP = 5000;

function loadDb() {
  return readJson(PATHS.blogDb, { settings: { autoPublish: false }, articles: [], researchLogs: [] });
}

function saveDb(db) {
  writeJson(PATHS.blogDb, db);
}

function uniqueSlug(base, taken) {
  let slug = base;
  let n = 2;
  while (taken.has(slug)) slug = `${base}-${n++}`;
  taken.add(slug);
  return slug;
}

/** Keep lib/daily-news.json in the shape app/daily-brief reads. */
function writeDailyNews(articles, lastUpdated) {
  const payload = {
    lastUpdated,
    articles: articles.map((a) => ({
      slug: a.slug,
      title: a.title,
      link: a.link,
      pubDate: a.pubDate,
      content: a.content,
      excerpt: a.excerpt,
      image: a.image,
      source: a.source,
    })),
  };
  writeJson(PATHS.dailyNews, payload);
  return payload;
}

/** Raw text of the lead story, the best available "source material". */
function sourceMaterialFor(brief, articles) {
  const lead = articles.find((a) => a.link === brief.lead.link);
  const parts = [lead?.content || brief.lead.excerpt || brief.lead.title];
  for (const s of brief.supporting) {
    const m = articles.find((a) => a.link === s.link);
    if (m?.content) parts.push(`--- ${m.source}: ${m.title}\n${m.content}`);
  }
  return parts.join("\n\n");
}

export async function runPipeline({ maxDrafts = MAX_DRAFTS_DEFAULT, ingestOnly = false, dryRun = false, env = process.env, now = new Date() } = {}) {
  const runKey = todayKey(now);
  const runId = `${runKey}-${hash(now.toISOString()).slice(0, 6)}`;
  const log = createLogger("pipeline", runId);
  const startedAt = now.toISOString();

  // ---- 1. Ingest -------------------------------------------------------
  const seenStore = readJson(PATHS.seen, { fingerprints: [], titles: [], updatedAt: null });
  const db = loadDb();
  const existingTitles = db.articles.map((a) => a.title);
  const titleIndex = [...(seenStore.titles || []), ...existingTitles].slice(-SEEN_CAP);

  const { articles, errors, stats } = await ingest({
    seenFingerprints: new Set(seenStore.fingerprints || []),
    titleIndex,
  });
  log.info("ingest complete", { ...stats });
  for (const e of errors) log.warn("source failed", e);

  // Ingest and cluster, then stop after showing what a real run would draft.
  // Nothing is written: no seen-state, daily brief, drafts, queue or run log.
  if (dryRun) {
    const clusters = clusterTopics(articles, { similarity: titleSimilarity, threshold: 0.45 });
    const planned = clusters.slice(0, maxDrafts).map((c) => ({
      title: c.lead.title,
      source: c.lead.source,
      score: c.score,
    }));
    log.info("dry run", { sources: stats.sources, articles: articles.length, clusters: clusters.length, planned: planned.length });
    return { runId, dryRun: true, stats, planned, drafted: [], errors };
  }

  // Persist seen state even when nothing else happens.
  const nextSeen = {
    fingerprints: [...new Set([...(seenStore.fingerprints || []), ...articles.map((a) => a.fingerprint)])].slice(-SEEN_CAP),
    titles: [...new Set([...(seenStore.titles || []), ...articles.map((a) => a.title)])].slice(-SEEN_CAP),
    updatedAt: new Date().toISOString(),
  };
  writeJson(PATHS.seen, nextSeen);

  // Refresh the daily brief from everything fetched (also de-duped).
  const briefPool = [];
  for (const a of articles) {
    if (!briefPool.find((b) => titleSimilarity(b.title, a.title) >= 0.7)) briefPool.push(a);
  }
  const daily = writeDailyNews(briefPool.slice(0, 40), new Date().toISOString());
  log.info("daily brief refreshed", { articles: daily.articles.length });

  if (ingestOnly) {
    const record = { runId, runKey, startedAt, finishedAt: new Date().toISOString(), mode: "ingest-only", stats };
    recordRun(record);
    return { runId, stats, drafted: [], errors };
  }

  // ---- 2. Classify, score, cluster -------------------------------------
  const clusters = clusterTopics(articles, { similarity: titleSimilarity, threshold: 0.45 });
  log.info("topics clustered", { clusters: clusters.length, top: clusters[0]?.lead.title });

  // ---- 3. Brief + draft + QA for the best candidates --------------------
  const queue = readJson(PATHS.queue, []);
  const queuedIds = new Set(queue.map((q) => q.briefId));
  const takenSlugs = new Set(db.articles.map((a) => a.slug));
  const drafted = [];
  const draftsThisRun = db.articles.filter((a) => a.batchId === runKey).length;
  const budget = Math.max(0, maxDrafts - draftsThisRun);

  for (const cluster of clusters) {
    if (drafted.length >= budget) break;
    const brief = buildBrief(cluster, { relatedPosts: db.articles.filter((a) => a.status === "PUBLISHED") });
    if (queuedIds.has(brief.id) || db.articles.some((a) => a.briefId === brief.id)) {
      log.info("skip: already handled", { title: brief.lead.title });
      continue;
    }

    const sourceMaterial = sourceMaterialFor(brief, articles);
    const internalLinks = db.articles
      .filter((a) => a.status === "PUBLISHED" && a.slug)
      .slice(-5)
      .map((a) => ({ title: a.title, slug: a.slug }));

    const draft = await writeDraft(brief, { internalLinks, sourceMaterial }, env);
    const qa = await runGates(draft, brief, { existingPosts: db.articles, sourceMaterial, env });
    const slug = uniqueSlug(draft.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80), takenSlugs);
    const nowIso = new Date().toISOString();

    const post = {
      id: `post-${Date.now()}-${drafted.length}`,
      slug,
      title: draft.title,
      excerpt: draft.excerpt,
      category: draft.category,
      pillar: brief.pillar,
      primaryKeyword: draft.primaryKeyword,
      secondaryKeywords: draft.secondaryKeywords,
      searchIntent: brief.searchIntent,
      location: "India",
      url: `/insights/${slug}`,
      sources: draft.sources.map((s) => s.url),
      author: "Unovia Advisory Research",
      reviewer: "",
      status: qa.status,
      publicationDate: "",
      updatedDate: nowIso,
      date: nowIso,
      readTime: `${draft.readTime} min read`,
      content: draft.body,
      fingerprint: cluster.lead.fingerprint,
      briefId: brief.id,
      promptVersion: draft.promptVersion,
      model: draft.model,
      qa: { verdict: qa.verdict, checks: qa.checks, checkedAt: qa.checkedAt },
      faq: draft.faq,
      internalLinks: draft.internalLinks,
      provenance: [{ source: brief.lead.source, url: brief.lead.link, fetchedAt: nowIso }],
      writer: draft.writer,
      fallbackReason: draft.fallbackReason,
      batchId: runKey,
    };
    db.articles.unshift(post);
    db.researchLogs.unshift({
      id: `log-${post.id}`,
      date: nowIso,
      source: brief.lead.source,
      title: brief.lead.title,
      url: brief.lead.link,
      status: qa.verdict === "fail" ? "FLAGGED" : "VERIFIED",
      notes: `pipeline ${runId}: ${qa.verdict} (${qa.checks.filter((c) => c.status !== "pass").map((c) => c.name).join(", ") || "all gates pass"})`,
    });
    queue.push({ briefId: brief.id, postId: post.id, slug, status: qa.status, score: brief.score, createdAt: nowIso });
    drafted.push({ id: post.id, slug, title: post.title, status: qa.status, verdict: qa.verdict, writer: draft.writer });
    log.info("drafted", { title: post.title, status: qa.status, verdict: qa.verdict, writer: draft.writer });
  }

  saveDb(db);
  writeJson(PATHS.queue, queue.slice(-500));

  // ---- 4. Record the run ----------------------------------------------
  const finished = { runId, runKey, startedAt, finishedAt: new Date().toISOString(), mode: "full", stats, drafted };
  recordRun(finished);
  log.info("run complete", { drafted: drafted.length, verdicts: drafted.map((d) => d.verdict) });

  // Alert: a run where every source failed, or nothing at all could be drafted
  // because of errors, is surfaced loudly in the log (and exits non-zero from
  // the CLI); per-draft gate failures stay in the review queue.
  if (stats.sources > 0 && stats.sources === stats.sourceFailures) {
    log.error("ALERT: all sources failed", { sources: stats.sources });
  } else if (drafted.length === 0 && errors.length > 0) {
    log.warn("ALERT: no drafts and source errors", { errors: errors.length });
  }

  return { runId, stats, drafted, errors };
}
