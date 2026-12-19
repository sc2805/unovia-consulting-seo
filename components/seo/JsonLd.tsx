// =============================================================================
// JsonLd — Reusable component for injecting JSON-LD structured data
// =============================================================================

interface JsonLdProps {
  data: Record<string, unknown>;
}

// One @graph per page: the site-wide entities (Organization, ProfessionalService,
// WebSite) plus the page's own schema, so every page carries consistent NAP and
// entity ids that answer engines can resolve to the same business.
export function GraphJsonLd({ data }: JsonLdProps) {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: "Unovia Consulting",
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: LOGO_URL },
        image: LOGO_URL,
        address: POSTAL_ADDRESS,
        telephone: "+91-72786-71467",
        email: "connect@unovia.in",
        sameAs: [
          "https://www.linkedin.com/in/unovia-consulting/",
          "https://www.instagram.com/unoviaconsulting",
        ],
      },
      { ...localBusinessSchema(), "@context": undefined },
      { ...webSiteSchema(), "@context": undefined },
      { ...data, "@context": undefined },
    ].map((node) => Object.fromEntries(Object.entries(node).filter(([k]) => k !== "@context"))),
  };
  return <JsonLd data={graph} />;
}

export default function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// =============================================================================
// Shared constants
// =============================================================================

const SITE_URL = "https://unovia.in";
const SITE_NAME = "UNoviA Consulting";
const LOGO_URL = `${SITE_URL}/logo.png`;
const OG_IMAGE_URL = `${SITE_URL}/opengraph-image`;

const POSTAL_ADDRESS = {
  "@type": "PostalAddress",
  streetAddress: "359 Beni Master Lane",
  addressLocality: "Kolkata",
  postalCode: "700061",
  addressRegion: "West Bengal",
  addressCountry: "IN",
};

const OPENING_HOURS = {
  "@type": "OpeningHoursSpecification",
  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  opens: "09:00",
  closes: "18:00",
};

// =============================================================================
// Pre-built schema generators
// =============================================================================

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    alternateName: "Unovia Consulting",
    url: SITE_URL,
    logo: LOGO_URL,
    image: LOGO_URL,
    description:
      "Premium financial consultancy powered by expert CAs and MBAs, offering wealth management, tax planning, GST advisory, and business consulting from Kolkata, India.",
    foundingDate: "2025",
    address: POSTAL_ADDRESS,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+91-72786-71467",
      contactType: "customer service",
      email: "connect@unovia.in",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi", "Bengali"],
    },
    sameAs: [
      "https://www.linkedin.com/in/unovia-consulting/",
      "https://www.instagram.com/unoviaconsulting",
    ],
  };
}

export function localBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}/#professional-service`,
    name: SITE_NAME,
    url: SITE_URL,
    image: LOGO_URL,
    telephone: "+91-72786-71467",
    email: "connect@unovia.in",
    priceRange: "$$",
    currenciesAccepted: "INR",
    paymentAccepted: "Cash, UPI, Bank Transfer",
    address: POSTAL_ADDRESS,
    geo: {
      "@type": "GeoCoordinates",
      latitude: 22.5726,
      longitude: 88.3639,
    },
    areaServed: [
      { "@type": "City", name: "Kolkata" },
      { "@type": "State", name: "West Bengal" },
      { "@type": "Country", name: "India" },
    ],
    openingHoursSpecification: [OPENING_HOURS],
    description:
      "Chartered Accountant-led financial advisory firm offering wealth management, tax planning, GST advisory, business consulting, virtual CFO services, and trademark registration in Kolkata.",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Financial & Business Advisory Services",
      itemListElement: [
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Wealth Management" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Tax Consultancy" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "GST Advisory & Compliance" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Business Consulting" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Virtual CFO Services" } },
        { "@type": "Offer", itemOffered: { "@type": "Service", name: "Trademark & Copyright Registration" } },
      ],
    },
  };
}

export function webSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: "Unovia Consulting",
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    description:
      "Strategic financial and business advisory by qualified CAs and MBAs.",
  };
}

export function serviceSchema(service: {
  title: string;
  description: string;
  slug: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.title,
    description: service.description,
    serviceType: service.title,
    url: `${SITE_URL}/services/${service.slug}`,
    provider: {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#professional-service`,
      name: SITE_NAME,
      url: SITE_URL,
      address: POSTAL_ADDRESS,
      telephone: "+91-72786-71467",
    },
    areaServed: [
      { "@type": "City", name: "Kolkata" },
      { "@type": "Country", name: "India" },
    ],
  };
}

export function articleSchema(article: {
  title: string;
  excerpt: string;
  slug: string;
  date: string;
  author: string;
  image?: string;
  modifiedDate?: string;
}) {
  const url = `${SITE_URL}/insights/${article.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: [article.image ?? OG_IMAGE_URL],
    datePublished: article.date,
    dateModified: article.modifiedDate ?? article.date,
    author: {
      "@type": "Organization",
      name: article.author || SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: LOGO_URL,
      },
    },
  };
}

export function faqSchema(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function newsArticleSchema(article: {
  title: string;
  excerpt: string;
  slug: string;
  date: string;
  source: string;
  image?: string;
}) {
  const url = `${SITE_URL}/daily-brief/${article.slug}`;
  const publisher = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: LOGO_URL },
  };
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.excerpt,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: [article.image ?? OG_IMAGE_URL],
    datePublished: article.date,
    dateModified: article.date,
    author: publisher,
    publisher,
    sourceOrganization: { "@type": "Organization", name: article.source },
  };
}

// =============================================================================
// Answer-first blocks (GEO/AEO) — short, self-contained, quotable text that an
// answer engine can lift without losing meaning.
// =============================================================================

export function KeyAnswer({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-8 p-6 bg-navy-900 text-white rounded-2xl border border-navy-800 shadow-lg relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-gold-400 to-gold-600" />
      <p className="text-xs font-bold uppercase tracking-[0.15em] text-gold-400 mb-2">
        Key answer
      </p>
      <div className="text-base md:text-lg text-gray-100 leading-relaxed [&_a]:text-gold-400 [&_a]:underline">
        {children}
      </div>
    </div>
  );
}

export function FaqList({ faqs }: { faqs: { q: string; a: string }[] }) {
  if (!faqs.length) return null;
  return (
    <section aria-labelledby="faq-heading" className="mt-14">
      <h2 id="faq-heading" className="text-2xl font-bold text-navy-900 mb-6">
        Frequently Asked Questions
      </h2>
      <div className="divide-y divide-gray-200 border-y border-gray-200">
        {faqs.map((faq, i) => (
          <details key={i} className="group py-4" open={i === 0}>
            <summary className="cursor-pointer list-none flex items-start justify-between gap-4 font-semibold text-navy-900">
              <span>{faq.q}</span>
              <span className="text-gold-600 group-open:rotate-45 transition-transform text-xl leading-none">
                +
              </span>
            </summary>
            <p className="mt-3 text-slate-600 leading-relaxed">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
