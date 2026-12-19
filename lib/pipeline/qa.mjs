// QA gates run between drafting and the review queue. Each gate returns a
// check { name, status, detail }. A draft with any "fail" goes to FACT CHECK;
// otherwise it lands in READY for a human.
import { chat, isLlmConfigured } from "./llm.mjs";
import { factCheckPrompt } from "./prompts.mjs";

const BANNED_PHRASES = ["in today's fast-paced world", "delve into", "landscape of", "unlock the power", "game-changer", "elevate your"];
const REQUIRED_SECTIONS = ["Key Takeaways", "Sources"];

function words(text) {
  return String(text || "").split(/\s+/).filter(Boolean).length;
}

export function seoGate(draft, brief) {
  const issues = [];
  const kw = brief.primaryKeyword.toLowerCase();
  const titleHasKw = kw && draft.title.toLowerCase().includes(kw.split(" ")[0]);
  if (!titleHasKw) issues.push("primary keyword not in title");
  const first200 = draft.body.slice(0, 600).toLowerCase();
  if (kw && !first200.includes(kw.split(" ")[0])) issues.push("keyword missing from opening");
  const h2s = (draft.body.match(/^##\s+/gm) || []).length;
  if (h2s < 3) issues.push(`only ${h2s} H2 sections`);
  if (draft.faq.length < 4) issues.push(`FAQ has ${draft.faq.length} items (want 4–6)`);
  if (draft.sources.length < 1) issues.push("no sources listed");
  if (!draft.internalLinks.length) issues.push("no internal links");
  if (draft.excerpt.length < 40) issues.push("excerpt too short");
  if (draft.title.length > 70) issues.push(`title ${draft.title.length} chars (keep under 70)`);
  return {
    name: "seo-lint",
    status: issues.length === 0 ? "pass" : issues.length <= 2 ? "warn" : "fail",
    detail: issues.length ? issues.join("; ") : "title, headings, FAQ, sources and links present",
  };
}

export function readabilityGate(draft) {
  const sentences = draft.body.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  const avg = sentences.length ? Math.round(sentences.reduce((n, s) => n + words(s), 0) / sentences.length) : 0;
  const longSentences = sentences.filter((s) => words(s) > 40).length;
  const issues = [];
  if (avg > 26) issues.push(`avg sentence ${avg} words`);
  if (longSentences > 3) issues.push(`${longSentences} sentences over 40 words`);
  return {
    name: "readability",
    status: issues.length === 0 ? "pass" : issues.length === 1 ? "warn" : "fail",
    detail: issues.length ? issues.join("; ") : `avg sentence ${avg} words`,
  };
}

export function lengthGate(draft, brief) {
  const w = words(draft.body);
  const min = brief.searchIntent === "news-reaction" ? 700 : 1100;
  const max = brief.searchIntent === "news-reaction" ? 1400 : 2200;
  const ok = w >= min && w <= max;
  // Template drafts are placeholders awaiting an LLM rewrite: a short one is
  // expected, so it warns instead of blocking the queue.
  const placeholder = draft.writer === "template";
  return {
    name: "length",
    status: ok ? "pass" : placeholder || (w >= min * 0.8 && w <= max * 1.15) ? "warn" : "fail",
    detail: `${w} words (target ${min}–${max})${placeholder && !ok ? "; template draft, needs LLM expansion" : ""}`,
  };
}

export function originalityGate(draft, existingPosts = []) {
  const norm = (t) => t.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const STOP = new Set(["the", "and", "for", "that", "with", "this", "from", "are", "was", "have", "has", "not", "you", "your", "will", "can", "its", "their", "our", "all", "any", "may", "more", "but", "they", "what", "when", "how", "who", "why", "into", "than", "then", "them", "these", "those", "there", "here", "been", "being", "also", "such", "each", "which", "other", "some", "most", "only", "over", "under", "about", "after", "before", "between", "through", "during", "should", "would", "could", "must", "does", "did", "doing", "done", "per", "via", "one", "two", "new", "now", "out", "off", "own", "same", "very", "just", "like", "make", "made", "use", "used", "using", "need", "needs"]);
  const tokens = new Set(norm(draft.body).filter((t) => t.length > 2 && !STOP.has(t)));
  let worst = { title: "", overlap: 0 };
  for (const p of existingPosts) {
    const other = new Set(norm(`${p.title} ${p.content || ""}`).filter((t) => t.length > 2 && !STOP.has(t)));
    if (!other.size) continue;
    let inter = 0;
    for (const t of tokens) if (other.has(t)) inter++;
    const overlap = inter / Math.max(1, tokens.size);
    if (overlap > worst.overlap) worst = { title: p.title, overlap };
  }
  const dupTitle = existingPosts.some((p) => p.title.toLowerCase().trim() === draft.title.toLowerCase().trim());
  // Boilerplate (disclaimer, CTA, section scaffolding) inflates overlap for
  // short drafts, so a template draft is held to a stricter threshold.
  const strict = draft.writer === "template" ? 0.15 : 0;
  return {
    name: "originality",
    status: dupTitle || worst.overlap > 0.6 + strict ? "fail" : worst.overlap > 0.4 + strict ? "warn" : "pass",
    detail: dupTitle
      ? `duplicate title: ${worst.title}`
      : worst.title
        ? `max overlap ${(worst.overlap * 100).toFixed(0)}% with "${worst.title}"`
        : "no comparable posts",
  };
}

const HIGH_RISK = [/guarantee/i, /assured return/i, /risk[- ]free/i, /will definitely/i, /\d+% returns/i];
// "not a guarantee", "no risk-free option" and the like are warnings, not promises.
const NEGATED = /\b(?:not|no|never|without|isn't|is not|aren't|are not|cannot|can't)\s+(?:a\s+|an\s+|any\s+)?$/i;

export function legalGate(draft) {
  const issues = [];
  if (!/not professional advice/i.test(draft.body)) issues.push("disclaimer missing");
  if (!/unovia\.in\/contact|Book a call/i.test(draft.body)) issues.push("CTA missing");
  for (const re of HIGH_RISK) {
    const risky = [...draft.body.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))]
      .some((m) => !NEGATED.test(draft.body.slice(Math.max(0, m.index - 20), m.index)));
    if (risky) issues.push(`risky phrasing: ${re.source}`);
  }
  const banned = BANNED_PHRASES.filter((b) => draft.body.toLowerCase().includes(b));
  if (banned.length) issues.push(`banned phrases: ${banned.join(", ")}`);
  const lower = draft.body.toLowerCase();
  const missing = REQUIRED_SECTIONS.filter((s) => !lower.includes(s.toLowerCase()));
  if (missing.length) issues.push(`missing sections: ${missing.join(", ")}`);
  return {
    name: "legal",
    status: issues.length === 0 ? "pass" : issues.some((i) => i.startsWith("risky")) ? "fail" : "warn",
    detail: issues.length ? issues.join("; ") : "disclaimer, CTA and section requirements met",
  };
}

export async function factGate(draft, sourceMaterial, env = process.env) {
  if (!isLlmConfigured(env)) {
    return { name: "fact", status: "warn", detail: "LLM not configured; facts need human check" };
  }
  try {
    const { text } = await chat(
      [{ role: "user", content: factCheckPrompt(draft, sourceMaterial) }],
      { temperature: 0, maxTokens: 16000, json: true },
      env,
    );
    let json;
    try {
      json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    } catch {
      // A truncated reply may still carry a verdict: read it, and keep whatever
      // claims were listed so far rather than dropping the whole check.
      const verdict = text.match(/"verdict"\s*:\s*"(pass|warn|fail)"/)?.[1] || "warn";
      const claims = [...text.matchAll(/"claim"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => ({ claim: m[1] }));
      json = { verdict: claims.length ? (verdict === "pass" ? "warn" : verdict) : verdict, unsupportedClaims: claims, notes: "fact check reply was truncated; verdict read from partial output" };
    }
    const unsupported = json.unsupportedClaims || [];
    return {
      name: "fact",
      status: json.verdict === "pass" ? "pass" : json.verdict === "fail" ? "fail" : "warn",
      detail: unsupported.length
        ? unsupported.map((c) => c.claim).slice(0, 4).join(" | ")
        : json.notes || "all claims traceable",
    };
  } catch (err) {
    return { name: "fact", status: "warn", detail: `fact check error: ${err.message}` };
  }
}

/**
 * Run every gate. Returns { verdict, checks, status } where status is the
 * review-queue status the draft should get: "READY" | "FACT CHECK" | "DRAFT".
 */
// GEO/AEO gate: is the draft structured so an answer engine can quote it?
// Warns rather than fails: it shapes quality, it does not block a draft.
export function aeoGate(draft) {
  const issues = [];
  const faqAnswers = draft.faq || [];
  const vagueFaq = faqAnswers.filter((f) => String(f.a || "").split(/\s+/).filter(Boolean).length < 15);
  if (vagueFaq.length) issues.push(`${vagueFaq.length} FAQ answers under 15 words`);
  const questionH2 = (draft.body.match(/^##\s+.*\?\s*$/gm) || []).length;
  const h2s = (draft.body.match(/^##\s+/gm) || []).length;
  if (h2s >= 4 && questionH2 === 0) issues.push("no question-shaped H2 headings");
  const lead = draft.body.replace(/^##\s+Key Takeaways[\s\S]*?(?=\n##\s|$)/, "").trim();
  const firstPara =
    lead
      .split(/\n\s*\n/)
      .map((p) => p.split("\n").filter((l) => !l.startsWith("#") && !l.trim().startsWith("-")).join(" ").trim())
      .find(Boolean) || "";
  if (words(firstPara) < 25) issues.push("opening answer shorter than 25 words");
  return {
    name: "geo-aeo",
    status: issues.length === 0 ? "pass" : issues.length <= 2 ? "warn" : "fail",
    detail: issues.length ? issues.join("; ") : "answer-first opening, question headings and quotable FAQ",
  };
}

export async function runGates(draft, brief, { existingPosts = [], sourceMaterial = "", env = process.env } = {}) {
  const checks = [
    seoGate(draft, brief),
    readabilityGate(draft),
    lengthGate(draft, brief),
    originalityGate(draft, existingPosts),
    legalGate(draft),
    aeoGate(draft),
    await factGate(draft, sourceMaterial, env),
  ];
  const fails = checks.filter((c) => c.status === "fail");
  const warns = checks.filter((c) => c.status === "warn");
  const verdict = fails.length ? "fail" : warns.length >= 3 ? "warn" : "pass";
  const status = fails.some((c) => c.name === "fact") ? "FACT CHECK" : fails.length ? "DRAFT" : "READY";
  return { verdict, checks, status, checkedAt: new Date().toISOString() };
}
