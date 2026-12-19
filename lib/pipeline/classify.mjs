// Classify articles into the four Unovia pillars, score them, cluster near
// duplicates into topics, and build a research brief per topic.

export const PILLARS = ["TAX", "GST", "WEALTH", "BUSINESS"];

const PILLAR_KEYWORDS = {
  GST: [
    "gst", "goods and services tax", "input tax credit", "itc", "gstr", "e-invoice", "einvoice",
    "gstn", "gst council", "igst", "cgst", "sgst", "reverse charge", "hsn",
  ],
  TAX: [
    "income tax", "itr", "tds", "tcs", "form 16", "advance tax", "capital gains", "hra",
    "new tax regime", "old tax regime", "section 80", "deduction", "assessment", "cbdt",
    "tax audit", "presumptive", "wealth tax", "tribunal", "faceless",
  ],
  WEALTH: [
    "mutual fund", "sip", "nifty", "sensex", "equity", "portfolio", "gold", "fixed deposit",
    "ppf", "nps", "insurance", "stock market", "dividend", "bond", "rupee", "inflation",
    "retirement", "smallcap", "midcap", "reit", "credit card", "loan", "home loan",
  ],
  BUSINESS: [
    "startup", "msme", "funding", "gdp", "rbi", "sebi", "ipo", "valuation", "merger",
    "acquisition", "compliance", "company", "board", "export", "import", "manufacturing",
    "investment", "policy", "budget", "economy", "bank", "interest rate", "repo rate",
  ],
};

/** Returns { pillar, scores, confidence }. */
export function classifyPillar(article) {
  const text = `${article.title} ${article.content || ""}`.toLowerCase();
  const scores = {};
  for (const p of PILLARS) {
    let s = 0;
    for (const kw of PILLAR_KEYWORDS[p]) {
      const hit = text.split(kw).length - 1;
      if (hit) s += hit * (kw.includes(" ") ? 2 : 1);
    }
    scores[p] = s;
  }
  // a hint from the publisher's beat breaks ties
  if (article.pillarHint && scores[article.pillarHint] !== undefined) scores[article.pillarHint] += 1;

  const ranked = PILLARS.slice().sort((a, b) => scores[b] - scores[a]);
  const best = ranked[0];
  const total = PILLARS.reduce((n, p) => n + scores[p], 0);
  return {
    pillar: total === 0 ? article.pillarHint || "BUSINESS" : best,
    scores,
    confidence: total === 0 ? 0.2 : Number((scores[best] / total).toFixed(2)),
  };
}

const HIGH_INTENT = ["how to", "deadline", "due date", "last date", "mistake", "penalty", "notice",
  "save tax", "checklist", "explained", "what is", "should you", "penny", "minimum", "cannot", "trap"];
const WEIGHTY = ["act", "section", "rule", "circular", "notification", "amendment", "bill", "regulator",
  "rbi", "sebi", "cbdt", "gstn", "court", "supreme", "high court", "scheme"];

/**
 * Score 0..100: freshness, relevance confidence, practical intent, authority of source,
 * and how much substance the article has. Higher = better candidate.
 */
export function scoreArticle(article, { now = new Date() } = {}) {
  const text = `${article.title} ${article.content || ""}`.toLowerCase();
  const ageHours = Math.max(0, (now - new Date(article.pubDate)) / 36e5);
  const freshness = Math.max(0, 30 - Math.min(30, ageHours / 4)); // 30 pts over 5 days
  const { confidence } = classifyPillar(article);
  const relevance = confidence * 25;
  const intent = HIGH_INTENT.filter((k) => text.includes(k)).length * 4;
  const authority = WEIGHTY.filter((k) => text.includes(k)).length * 3;
  const substance = Math.min(10, Math.floor((article.content || "").length / 120));
  const total = Math.round(Math.min(100, freshness + relevance + Math.min(15, intent) + Math.min(15, authority) + substance));
  return {
    total,
    breakdown: {
      freshness: Math.round(freshness),
      relevance: Math.round(relevance),
      intent: Math.min(15, intent),
      authority: Math.min(15, authority),
      substance,
    },
  };
}

/**
 * Cluster articles about the same story (title similarity), keep the highest scored
 * member as the cluster lead, and return clusters sorted by score.
 */
export function clusterTopics(articles, { similarity, threshold = 0.45 } = {}) {
  const clusters = [];
  for (const article of articles) {
    const c = clusters.find((cl) => similarity(cl.lead.title, article.title) >= threshold);
    if (c) c.members.push(article);
    else clusters.push({ lead: article, members: [article] });
  }
  return clusters
    .map((c) => {
      const scores = c.members.map((m) => ({ article: m, ...scoreArticle(m) }));
      scores.sort((a, b) => b.total - a.total);
      return { ...c, score: scores[0].total, scores, lead: scores[0].article };
    })
    .sort((a, b) => b.score - a.score);
}

const PILLAR_ANGLE = {
  TAX: "what an Indian taxpayer should do about it",
  GST: "what a business owner filing GST should do about it",
  WEALTH: "what an investor or saver should do about it",
  BUSINESS: "what an Indian founder or SME should do about it",
};

/** A structured brief the draft step consumes. */
export function buildBrief(cluster, { relatedPosts = [] } = {}) {
  const { lead } = cluster;
  const { pillar, scores } = classifyPillar(lead);
  const score = cluster.score;
  const supporting = cluster.members.slice(1, 4).map((m) => ({
    title: m.title,
    source: m.source,
    link: m.link,
  }));
  const primaryKeyword = lead.title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 5)
    .join(" ");
  return {
    id: lead.fingerprint,
    pillar,
    pillarScores: scores,
    angle: PILLAR_ANGLE[pillar],
    primaryKeyword,
    searchIntent: /how to|checklist|mistake|should you|what is/.test(lead.title.toLowerCase())
      ? "informational"
      : "news-reaction",
    lead: {
      title: lead.title,
      link: lead.link,
      source: lead.source,
      pubDate: lead.pubDate,
      excerpt: lead.excerpt,
    },
    supporting,
    score,
    priority: score >= 70 ? "high" : score >= 50 ? "medium" : "low",
    relatedPosts: relatedPosts.slice(0, 5).map((p) => ({ slug: p.slug, title: p.title })),
    createdAt: new Date().toISOString(),
  };
}
