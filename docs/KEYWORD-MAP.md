# Keyword → URL map

One primary keyword per page, so pages never compete with each other for the same
query. Update this whenever a page is added or its focus changes; run
`node scripts/seo-audit.mjs` to check the published corpus for cannibalization.

## Money pages (service intent)

| Primary keyword | URL | Intent | Cluster (supporting articles) |
| --- | --- | --- | --- |
| chartered accountant kolkata | `/` | local money | all pillars |
| tax consultancy india | `/services/tax-consultancy` | money | HRA, 80C, capital gains, advance tax, NRI tax, ITR |
| gst advisory | `/services/gst-advisory` | money | GST registration, GSTR-1/3B, ITC, e-invoicing, Rule 37A |
| wealth management india | `/services/wealth-management` | money | SIP vs lumpsum, asset allocation, REITs, PMS, private credit |
| business consulting | `/services/business-consulting` | money | strategy, scaling, contracts |
| virtual cfo services | `/services/virtual-cfo` | money | cash-flow, MIS, investor readiness |
| trademark registration india | `/services/trademark-copyright` | money | trademark vs copyright, filing process |
| sip lumpsum calculator | `/calculators/sip-lumpsum` | tool | SIP vs lumpsum |

## Pillars → clusters

- **Tax pillar** (`/services/tax-consultancy`): HRA exemption, Section 80C limits,
  new vs old regime, capital gains (property, equity), advance tax dates, NRI
  taxation, notice and ITR forms.
- **GST pillar** (`/services/gst-advisory`): registration thresholds, GSTR-1 vs
  3B, input tax credit, Rule 37A, e-invoicing, annual return.
- **Wealth pillar** (`/services/wealth-management`): SIP vs lumpsum, asset
  allocation, HNW platforms, private credit, REITs, PMS.
- **Business pillar** (`/services/business-consulting`, `/services/virtual-cfo`):
  cash flow, pricing, contracts, funding readiness.

## Informational hubs

| Primary keyword | URL |
| --- | --- |
| financial insights india | `/insights` |
| daily market brief india | `/daily-brief` |

## Rules

- Long-tail India-specific queries ("gst rule 37A itc reversal", "section 54 property capital gains") win first for a young domain: target them before head terms.
- A new article takes a keyword no page owns yet; if it overlaps one, refresh the existing page instead of publishing a near-duplicate.
- A keyword in the pipeline's `primaryKeyword` field is the page's declared owner, and the audit flags any repeat.
