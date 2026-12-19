#!/usr/bin/env node
// Prebuild: make sure the daily brief data the app imports exists.
// It no longer publishes blog posts. Content is drafted by the daily pipeline
// into the review queue (see lib/pipeline/run.mjs) and published only after
// review, so a build never invents a PUBLISHED article.
//
// We do not hit the network here: builds must be reproducible. If
// lib/daily-news.json is missing we write an empty, valid file.
import fs from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "lib", "daily-news.json");
if (!fs.existsSync(file)) {
  fs.writeFileSync(file, JSON.stringify({ lastUpdated: new Date().toISOString(), articles: [] }, null, 2));
  console.log("[prebuild] created empty lib/daily-news.json");
} else {
  console.log("[prebuild] lib/daily-news.json present");
}
