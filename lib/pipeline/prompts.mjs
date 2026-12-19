// Versioned drafting prompt. Bump PROMPT_VERSION whenever the wording or the
// output contract changes, so every stored draft records which prompt made it.

export const PROMPT_VERSION = "unovia-draft-v3";

// GEO/AEO rules shared by every article prompt: written so an answer engine can
// lift a sentence and still have it be true, complete and attributable.
export const ANSWER_FIRST_STYLE = `
ANSWER-FIRST (GEO/AEO) RULES:
- Open the body with one direct answer paragraph (2–3 sentences) that fully answers the reader's question on its own, before any background. Lead with the primary keyword in that first sentence.
- Use question-shaped H2 headings where natural ("What does the circular change?", "Who does it apply to?", "How much can you save?"), and answer each heading's question in its first sentence under the heading.
- Keep each paragraph self-contained: name the subject instead of "it" or "this", so a quoted sentence still makes sense out of context.
- Prefer concrete, attributable facts: dates, section numbers, amounts, forms, and the source name ("per the RBI circular of ..."). Every number must come from the material.
- FAQ answers must be quotable on their own: restate the question's subject, give the number or answer first, then one sentence of context.
`.trim();

export const HOUSE_STYLE = `
You write as Unovia, an Indian consulting firm (tax, GST, wealth, business advisory) based in Kolkata.
Voice: plain, specific, a practitioner talking to a client. No hype, no "in today's fast-paced world",
no "delve", no "landscape", no em-dash pile-ups. Short paragraphs. Concrete numbers and dates when the
sources give them. Indian context (INR, FY/AY notation, ITR forms, GST returns, RBI/SEBI where relevant).
You never invent a figure, section number, date or circular. If a fact is not in the provided material,
say what is known and point to the official source instead.
`.trim();

export const DISCLAIMER =
  "This article is general information from Unovia, not professional advice for your specific situation. For a decision on your own numbers, talk to a Unovia advisor.";

export const CTA = "Need a second opinion on this? Unovia's advisors handle tax, GST, wealth and business questions every day. Book a call at https://unovia.in/contact.";

/** JSON contract the model must return for a pillar article. */
export function pillarArticlePrompt(brief, { internalLinks = [], sourceMaterial = "" } = {}) {
  const links = internalLinks.length
    ? internalLinks.map((l) => `- ${l.title} → ${l.url || `/insights/${l.slug}`}`).join("\n")
    : "- (none available)";
  return `
${HOUSE_STYLE}

${ANSWER_FIRST_STYLE}

TASK: Write a pillar article of ${"1,200"}–${"2,000"} words in markdown (body only, no H1).
PILLAR: ${brief.pillar}
ANGLE: ${brief.angle}
STORIES BEHIND IT:
${brief.lead.title} (${brief.lead.source}, ${brief.lead.link})
${brief.supporting.map((s) => `- ${s.title} (${s.source})`).join("\n") || ""}
PRIMARY KEYWORD: ${brief.primaryKeyword}
SEARCH INTENT: ${brief.searchIntent}

SOURCE MATERIAL (may be partial; do not invent beyond it):
"""
${sourceMaterial.slice(0, 12000)}
"""

INTERNAL LINKS to weave in naturally (use 2–4):
${links}

RETURN STRICT JSON with exactly these keys:
{
  "title": "under 65 chars, plain, keyword early",
  "excerpt": "1–2 sentences, what the reader gets",
  "body": "markdown, 1200–2000 words, H2/H3 sections, starts with a Key Takeaways block (4–6 bullets)",
  "primaryKeyword": "...",
  "secondaryKeywords": ["...", "..."],
  "faq": [{"q": "...", "a": "2–4 sentence direct answer"}],   // 4–6, answers quotable on their own
  "sources": [{"title": "...", "url": "..."}],
  "internalLinks": [{"title": "...", "slug": "..."}],
  "category": "${brief.pillar}",
  "readTime": 8,
  "tags": ["..."]
}
The body must end with a "## Sources" list of the links you used, then the disclaimer and CTA lines:
"${DISCLAIMER}"
"${CTA}"

RULES:
- "title" must be 70 characters or fewer (aim for 55–65) and must contain the primary keyword or its main word early.
- "faq" must have 4–6 items, "sources" at least one real link from the material, "internalLinks" 2–4 entries copied from INTERNAL LINKS above (title and slug only, e.g. {"title": "...", "slug": "..."}).
- The body must contain at least 3 "## " sections and must link to the internal pages inline, e.g. [anchor text](/insights/<slug>).
- Every key in the JSON contract must be present, even if a list is short.
`.trim();
}

/** Shorter reaction piece to a single news item. */
export function newsReactionPrompt(brief, { internalLinks = [], sourceMaterial = "" } = {}) {
  return `
${HOUSE_STYLE}

${ANSWER_FIRST_STYLE}

TASK: Write a news reaction of 800–1200 words in markdown (body only, no H1) about:
${brief.lead.title} (${brief.lead.source}, ${brief.lead.link})
PILLAR: ${brief.pillar} · ANGLE: ${brief.angle}
PRIMARY KEYWORD: ${brief.primaryKeyword}

SOURCE MATERIAL:
"""
${sourceMaterial.slice(0, 8000)}
"""

INTERNAL LINKS (use 1–3): ${internalLinks.map((l) => `${l.title} → /insights/${l.slug}`).join("; ") || "none"}

RETURN STRICT JSON with the same keys as a pillar article, but "body" is 800–1200 words and
still starts with a short Key Takeaways block and ends with Sources, disclaimer and CTA:
"${DISCLAIMER}"
"${CTA}"

RULES:
- "title" must be 70 characters or fewer (aim for 55–65) and must contain the primary keyword or its main word early.
- "faq" must have 4–6 items, "sources" at least one real link from the material, "internalLinks" 1–3 entries copied from INTERNAL LINKS above (title and slug only).
- Every key in the JSON contract must be present, even if a list is short.
`.trim();
}

/** Prompt used by the QA fact gate: only check, never rewrite. */
export function factCheckPrompt(article, sourceMaterial) {
  return `
You are a fact gate. Compare the claims in the ARTICLE against the SOURCE MATERIAL.
Mark a claim as unsupported if it states a number, date, section, circular or name that the
material does not contain. Do not use outside knowledge.

ARTICLE:
"""
${article.body.slice(0, 14000)}
"""

SOURCE MATERIAL:
"""
${sourceMaterial.slice(0, 12000)}
"""

RETURN STRICT JSON:
{ "verdict": "pass" | "warn" | "fail",
  "unsupportedClaims": [{"claim": "...", "why": "..."}],
  "notes": "one line" }
`.trim();
}
