// Content sources for the Unovia daily pipeline.
//
// Each source is a public RSS/Atom feed. A source that fails is logged and
// skipped; it never blocks the rest of the run.
//
// `pillar` is only a hint for the publisher's beat. The pillar of an individual
// article is classified from its own text (see ingest.mjs).

export const SOURCES = [
  // --- Markets & business press ---------------------------------------
  {
    id: "et-markets",
    name: "Economic Times",
    url: "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
    pillar: "BUSINESS",
    enabled: true,
  },
  {
    id: "et-wealth",
    name: "Economic Times Wealth",
    url: "https://economictimes.indiatimes.com/wealth/rssfeeds/837555174.cms",
    pillar: "WEALTH",
    enabled: true,
  },
  {
    id: "et-economy",
    name: "Economic Times Economy",
    url: "https://economictimes.indiatimes.com/economy/rssfeeds/1373380680.cms",
    pillar: "BUSINESS",
    enabled: true,
  },
  {
    id: "livemint-money",
    name: "Livemint",
    url: "https://www.livemint.com/rss/money",
    pillar: "WEALTH",
    enabled: true,
  },
  {
    id: "business-standard-economy",
    name: "Business Standard",
    url: "https://www.business-standard.com/rss/economy-policy-10201.rss",
    pillar: "BUSINESS",
    enabled: true,
  },
  {
    id: "moneycontrol-business",
    name: "Moneycontrol",
    url: "https://www.moneycontrol.com/rss/business.xml",
    pillar: "BUSINESS",
    enabled: false, // blocks non-browser clients (403)
  },

  // --- Government & regulator feeds -----------------------------------
  // These endpoints change occasionally; a failure is logged, not fatal.
  {
    id: "pib",
    name: "Press Information Bureau",
    url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
    pillar: "BUSINESS",
    enabled: false, // serves an HTML page, not RSS (checked 2026-12-19); re-enable when PIB restores the feed
  }, {
    id: "rbi",
    name: "Reserve Bank of India",
    url: "https://www.rbi.org.in/pressreleases_rss.xml",
    pillar: "BUSINESS",
    enabled: true,
  },
  {
    id: "sebi",
    name: "SEBI",
    url: "https://www.sebi.gov.in/sebirss.xml",
    pillar: "WEALTH",
    enabled: true,
  },
  {
    id: "income-tax",
    name: "Income Tax Department",
    url: "https://incometaxindia.gov.in/Lists/WhatsNew/Tax%20Payers%20Corner.xml",
    pillar: "TAX",
    enabled: false, // incometaxindia.gov.in returns 403 to feed clients
  },
  {
    id: "gst-council",
    name: "GST Council",
    url: "https://gstcouncil.gov.in/rss.xml",
    pillar: "GST",
    enabled: true,
  },
];

export function enabledSources() {
  return SOURCES.filter((s) => s.enabled !== false);
}
