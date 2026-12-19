import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import ServicesGrid from "@/components/sections/ServicesGrid";
import TrustIndicators from "@/components/sections/TrustIndicators";
import Testimonials from "@/components/sections/Testimonials";
import InsightsPreview from "@/components/sections/InsightsPreview";
import CTABanner from "@/components/sections/CTABanner";
import JsonLd, { organizationSchema, localBusinessSchema, webSiteSchema } from "@/components/seo/JsonLd";

// =============================================================================
// Home Page — Landing page assembling all major sections
// =============================================================================

export const metadata: Metadata = {
  title: "UNoviA Consulting — Strategic Financial & Business Advisory in Kolkata",
  description:
    "CA-led wealth management, tax planning, GST advisory, virtual CFO and business consulting from Kolkata. Institutional-grade financial guidance for individuals and businesses.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "UNoviA Consulting — Strategic Financial & Business Advisory",
    description:
      "CA-led wealth management, tax planning, GST advisory, virtual CFO and business consulting from Kolkata.",
    url: "/",
    type: "website",
  },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationSchema()} />
      <JsonLd data={localBusinessSchema()} />
      <JsonLd data={webSiteSchema()} />
      <Hero />
      <ServicesGrid />
      <TrustIndicators />
      <Testimonials />
      <InsightsPreview />
      <CTABanner />
    </>
  );
}
