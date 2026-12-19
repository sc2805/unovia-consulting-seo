// Persisted pipeline state and helpers shared by every stage.
//
// The project still stores data as JSON files under lib/, which works on a
// long-running host but not on serverless (the filesystem is read-only and
// ephemeral). Every read/write here goes through this one module so the
// storage backend can be swapped for Postgres/Supabase/Neon later without
// touching the stages.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const ROOT = process.cwd();
export const STATE_DIR = path.join(ROOT, "lib", "pipeline", "state");

export const PATHS = {
  seen: path.join(STATE_DIR, "seen.json"),
  queue: path.join(STATE_DIR, "queue.json"),
  runs: path.join(STATE_DIR, "runs.json"),
  briefs: path.join(STATE_DIR, "briefs.json"),
  blogDb: path.join(ROOT, "lib", "blog-db.json"),
  dailyNews: path.join(ROOT, "lib", "daily-news.json"),
};

export function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file); // atomic-ish: never leaves a half-written file
}

/** YYYY-MM-DD in IST, used as the idempotency key for runs. */
export function todayKey(now = new Date()) {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function hash(s) {
  return crypto.createHash("sha256").update(String(s)).digest("hex").slice(0, 12);
}

/** Small structured logger: one JSON line per event, kept in memory and printed. */
export function createLogger(stage, runId) {
  const lines = [];
  const emit = (level, msg, extra = {}) => {
    const entry = { ts: new Date().toISOString(), level, stage, runId, msg, ...extra };
    lines.push(entry);
    const tag = `[${stage}]`;
    if (level === "error") console.error(tag, msg, extra);
    else console.log(tag, msg, Object.keys(extra).length ? extra : "");
  };
  return {
    lines,
    info: (msg, extra) => emit("info", msg, extra),
    warn: (msg, extra) => emit("warn", msg, extra),
    error: (msg, extra) => emit("error", msg, extra),
  };
}

/** Run fn with a timeout; resolves/rejects with the timeout message. */
export function withTimeout(promise, ms, label = "operation") {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Retry with exponential backoff. */
export async function retry(fn, { attempts = 3, baseMs = 500, label = "task" } = {}) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn(i);
    } catch (err) {
      lastErr = err;
      if (i < attempts) await new Promise((r) => setTimeout(r, baseMs * 2 ** (i - 1)));
    }
  }
  throw new Error(`${label} failed after ${attempts} attempts: ${lastErr?.message || lastErr}`);
}

/** Append a run record, keeping the last 200. */
export function recordRun(record) {
  const runs = readJson(PATHS.runs, []);
  runs.unshift(record);
  writeJson(PATHS.runs, runs.slice(0, 200));
}
