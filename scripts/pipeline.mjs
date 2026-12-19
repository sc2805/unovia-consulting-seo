#!/usr/bin/env node
// CLI entry for the daily pipeline. Schedulers call this (or the API route).
//
//   node scripts/pipeline.mjs                  # full run
//   node scripts/pipeline.mjs --ingest-only    # refresh daily brief only
//   node scripts/pipeline.mjs --max-drafts 3
//   node scripts/pipeline.mjs --dry-run         # fetch + cluster, write nothing
import { loadEnv } from "../lib/pipeline/env.mjs";
import { runPipeline } from "../lib/pipeline/run.mjs";

loadEnv();

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1] ?? fallback;
};

const maxDrafts = Number(flag("--max-drafts", 2));
const ingestOnly = args.includes("--ingest-only");
const dryRun = args.includes("--dry-run");

try {
  const result = await runPipeline({ maxDrafts, ingestOnly, dryRun });
  console.log("\nSummary");
  console.log(JSON.stringify({ runId: result.runId, stats: result.stats, planned: result.planned, drafted: result.drafted, errors: result.errors }, null, 2));
  // A run that could not reach any source is a failure worth alerting on.
  if (result.stats.sources > 0 && result.stats.sources === result.stats.sourceFailures) {
    console.error("All sources failed");
    process.exit(1);
  }
} catch (err) {
  console.error("[pipeline] fatal:", err.stack || err.message || err);
  process.exit(1);
}
