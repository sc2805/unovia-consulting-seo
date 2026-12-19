// Draft stage: turn a brief into an article.
//
// Two writers:
//  - llmWriter: uses the provider-agnostic client with the versioned prompt.
//  - templateWriter: deterministic fallback when no LLM key is configured, so
//    the pipeline still produces a DRAFT (never auto-published) for review.
import { chat, isLlmConfigured } from "./llm.mjs";
import { pillarArticlePrompt, newsReactionPrompt, PROMPT_VERSION, DISCLAIMER, CTA } from "./prompts.mjs";
import { classifyPillar } from "./classify.mjs";

function parseJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object in model output");
  return JSON.parse(raw.slice(start, end + 1));
}

const TITLE_MAX = 70;
const TRAILING_STOP = new Set(["a", "an", "the", "and", "or", "of", "on", "in", "to", "for", "at", "by", "with", "as", "is", "are", "from", "about", "what", "how"]);

/** Keep a title within the SEO limit without cutting mid-word or on a dangling preposition. */
export function fitTitle(title, keyword = "", fallback = "") {
  const clean = (t) => String(t || "").replace(/\s+/g, " ").trim();
  const firstWord = String(keyword || "").split(" ")[0].toLowerCase();
  const fit = (t) => {
    let out = clean(t);
    if (out.length > TITLE_MAX) {
      out = out.slice(0, TITLE_MAX);
      out = out.slice(0, out.lastIndexOf(" ")).replace(/[\s:;,.\-–]+$/, "");
      while (TRAILING_STOP.has(out.split(" ").pop().toLowerCase())) out = out.slice(0, out.lastIndexOf(" ")).trim();
    }
    return out;
  };
  let t = fit(title);
  if (firstWord && !t.toLowerCase().includes(firstWord)) t = fit(clean(fallback)) || t;
  return t;
}

/**
 * The model often returns all sections as ### or a bolded "Key takeaways" line.
 * Promote the shallowest heading level to ## so the page outline and the QA
 * section checks see real H2s.
 */
export function normalizeHeadings(body) {
  let out = String(body || "")
    .replace(/^\*\*\s*key\s*takeaways?\s*\*\*\s*$/im, "## Key Takeaways")
    .replace(/^#\s+key\s*takeaways?\s*$/im, "## Key Takeaways");
  const levels = [...out.matchAll(/^(#{1,6})\s+/gm)].map((m) => m[1].length);
  const min = levels.length ? Math.min(...levels) : 0;
  if (min > 2 || min === 1) {
    const shift = 2 - min;
    out = out.replace(/^(#{1,6})(\s+)/gm, (_, hashes, sp) => {
      const level = Math.min(6, Math.max(2, hashes.length + shift));
      return "#".repeat(level) + sp;
    });
  }
  return out;
}

function normalizeDraft(d, brief, { internalLinks = [] } = {}) {
  let body = normalizeHeadings(String(d.body || "").trim());
  const words = body.split(/\s+/).filter(Boolean).length;
  const keyword = String(d.primaryKeyword || brief.primaryKeyword || "").trim();
  // The keyword should appear in the opening prose, not only in a heading.
  const opening = body.slice(0, 600).toLowerCase();
  if (keyword && !opening.includes(keyword.split(" ")[0].toLowerCase()) && body.length > 200) {
    // Open with a short keyword-bearing lead, so the keyword appears in the prose.
    const lead = String(d.excerpt || brief.lead.excerpt || "").trim();
    const kwWord = keyword.split(" ")[0];
    const sentence = lead && lead.toLowerCase().includes(kwWord.toLowerCase())
      ? lead
      : `Our read of the ${keyword}${lead ? `: ${lead}` : " and what it changes for Indian businesses."}`;
    body = `${sentence}\n\n${body}`;
  }
  const fallbackSources = [
    { title: brief.lead.source, url: brief.lead.link },
    ...brief.supporting.map((s) => ({ title: s.source, url: s.link })),
  ];
  const sources = Array.isArray(d.sources) ? d.sources.filter((s) => s?.url) : [];
  const links = Array.isArray(d.internalLinks) ? d.internalLinks.filter((l) => l?.slug) : [];
  const faq = Array.isArray(d.faq) ? d.faq.filter((f) => f?.q && f?.a).slice(0, 6) : [];
  return {
    title: fitTitle(d.title || brief.lead.title, brief.primaryKeyword, brief.lead.title).slice(0, 120),
    excerpt: String(d.excerpt || brief.lead.excerpt || "").slice(0, 320),
    body,
    wordCount: words,
    primaryKeyword: d.primaryKeyword || brief.primaryKeyword,
    secondaryKeywords: Array.isArray(d.secondaryKeywords) ? d.secondaryKeywords.slice(0, 8) : [],
    faq,
    sources: sources.length ? sources : fallbackSources,
    internalLinks: links.length ? links : internalLinks.slice(0, 4).map((l) => ({ title: l.title, slug: l.slug })),
    category: d.category || brief.pillar,
    readTime: Number(d.readTime) || Math.max(3, Math.round(words / 220)),
    tags: Array.isArray(d.tags) ? d.tags.slice(0, 8) : [brief.pillar.toLowerCase()],
  };
}


/** The model sometimes drops the FAQ from a long JSON reply; ask for it in a short second call. */
async function fetchFaq(body, brief, env) {
  try {
    const { text } = await chat(
      [{
        role: "user",
        content: `From this ${brief.pillar} article by Unovia, the Indian consulting firm in Kolkata, write 4–6 FAQ entries a reader would actually search for.
Each answer must be 2–4 sentences, quotable on its own, grounded only in the article, and must not invent figures or dates.
PRIMARY KEYWORD: ${brief.primaryKeyword}

ARTICLE:
"""
${body.slice(0, 10000)}
"""

RETURN STRICT JSON: {"faq": [{"q": "...", "a": "..."}]}`,
      }],
      { temperature: 0.2, maxTokens: 6000, json: true },
      env,
    );
    const json = parseJson(text);
    return Array.isArray(json.faq) ? json.faq.filter((f) => f?.q && f?.a).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export async function llmWriter(brief, { internalLinks = [], sourceMaterial = "", kind = "pillar" } = {}, env = process.env) {
  const prompt = kind === "news"
    ? newsReactionPrompt(brief, { internalLinks, sourceMaterial })
    : pillarArticlePrompt(brief, { internalLinks, sourceMaterial });
  const messages = [{ role: "user", content: prompt }];
  let text, model, parsed;
  for (let attempt = 0; attempt < 2; attempt++) {
    ({ text, model } = await chat(
      messages,
      { temperature: attempt ? 0.2 : 0.35, maxTokens: attempt ? 24000 : 16000, json: true },
      env,
    ));
    try {
      parsed = parseJson(text);
      break;
    } catch (err) {
      if (attempt === 1) throw err;
      // One retry: the streamed reply sometimes loses its JSON wrapper.
      messages.push({ role: "assistant", content: text.slice(0, 2000) || "(empty)" });
      messages.push({ role: "user", content: "Your reply did not contain a complete JSON object. Rewrite the full article now and return ONLY the strict JSON object from the contract, no prose before or after it." });
    }
  }
  const draft = normalizeDraft(parsed, brief, { internalLinks });
  if (draft.faq.length < 4) {
    const extra = await fetchFaq(draft.body, brief, env);
    if (extra.length) draft.faq = extra;
  }
  return { ...draft, writer: "llm", model, promptVersion: PROMPT_VERSION };
}

/** Deterministic fallback: an honest, structured draft from the brief and feed text. */
export function templateWriter(brief, { sourceMaterial = "", internalLinks = [] } = {}) {
  const p = brief.pillar;
  const title = fitTitle(brief.lead.title, brief.primaryKeyword);
  const material = sourceMaterial.replace(/\s+/g, " ").trim();
  // Split the feed text into readable paragraphs rather than dumping one blob.
  const paragraphs = material
    .split(/(?<=[.!?])\s+(?=[A-Z])/)
    .reduce((acc, sentence) => {
      const last = acc[acc.length - 1];
      if (last && (last + " " + sentence).length < 480) acc[acc.length - 1] = `${last} ${sentence}`;
      else acc.push(sentence);
      return acc;
    }, [])
    .filter((s) => s.length > 60)
    .slice(0, 8);

  const checkpoints = {
    TAX: ["Whether the change affects a form or due date you file this year", "Any deduction or regime choice it touches", "Whether you need an amended return"],
    GST: ["Whether your GSTR filings are affected", "Whether input tax credit on your purchases changes", "Whether invoices or e-invoicing need updating"],
    WEALTH: ["How it affects your allocation or SIPs", "Any interest-rate or valuation effect on your holdings", "Whether your goals or timelines change"],
    BUSINESS: ["How it affects your contracts or compliance calendar", "Any cash-flow or funding implication", "Whether your filings, registrations or disclosures change"],
  }[p] || ["What the change means for your filings", "What to review in your records", "Whether to act now or wait"];

  const faq = [
    { q: "What happened?", a: brief.lead.excerpt || brief.lead.title },
    { q: "Who is affected?", a: `Anyone dealing with ${p.toLowerCase()} matters: ${brief.angle}.` },
    { q: "What should I do next?", a: "Check the official notification, then confirm with an advisor before changing filings or investments." },
    { q: "Where can I read the original?", a: brief.lead.link },
  ];

  const takeaways = [
    `${brief.lead.title} (${brief.lead.source}).`,
    `Bottom line: ${brief.angle}.`,
    "Check the three points below against your own records.",
    "Unovia advisors can confirm how it applies to you.",
  ];

  const body = [
    "## Key Takeaways",
    ...takeaways.map((t) => `- ${t}`),
    "",
    // Answer-first: the reader's question answered in the opening paragraph,
    // with the subject named so the paragraph still reads true out of context.
    `In short: ${brief.lead.excerpt || brief.lead.title} This is a ${p.toLowerCase()} update, and the practical question is ${brief.angle}. The sections below cover what changed, who it affects, and what to check in your own records.`,
    "",
    "## What happened?",
    paragraphs[0] || brief.lead.excerpt || brief.lead.title,
    "",
    ...(paragraphs.length > 1 ? ["## The details", ...paragraphs.slice(1).flatMap((p) => [p, ""])] : []),
    "## Why does it matter for you?",
    `This is a ${p.toLowerCase()} item. The practical question is ${brief.angle}.`,
    "",
    "## What should you check?",
    ...checkpoints.map((c) => `- ${c}`),
    "- If you are unsure, get a second opinion before acting.",
    "",
    "## What Unovia can do",
    "Our advisors in Kolkata review these updates against your actual filings, invoices and portfolio, and tell you whether anything changes for you.",
    "",
    "## Sources",
    `- [${brief.lead.source}](${brief.lead.link})`,
    ...brief.supporting.map((s) => `- [${s.source}](${s.link})`),
    "",
    DISCLAIMER,
    "",
    CTA,
  ].join("\n");
  return {
    title,
    excerpt: brief.lead.excerpt || `A ${p.toLowerCase()} brief on: ${brief.lead.title}`,
    body,
    wordCount: body.split(/\s+/).length,
    primaryKeyword: brief.primaryKeyword,
    secondaryKeywords: [],
    faq,
    sources: [{ title: brief.lead.source, url: brief.lead.link }, ...brief.supporting.map((s) => ({ title: s.source, url: s.link }))],
    internalLinks,
    category: p,
    readTime: 4,
    tags: [p.toLowerCase(), "daily-brief"],
    writer: "template",
    model: "none",
    promptVersion: "template-v1",
  };
}

/** Pick the writer: LLM when configured, template otherwise. */
export async function writeDraft(brief, opts = {}, env = process.env) {
  const kind = brief.searchIntent === "news-reaction" ? "news" : "pillar";
  if (isLlmConfigured(env)) {
    try {
      return await llmWriter(brief, { ...opts, kind }, env);
    } catch (err) {
      const fallback = templateWriter(brief, opts);
      return { ...fallback, writer: "template", fallbackReason: String(err.message || err) };
    }
  }
  return templateWriter(brief, opts);
}

export { classifyPillar };
