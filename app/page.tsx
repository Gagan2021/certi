import { HeroSection } from "@/components/landing/hero-section";
import { PainPointsSection } from "@/components/landing/pain-points-section";
import { FeaturesGrid } from "@/components/landing/features-grid";
import { ScreenshotsSection } from "@/components/landing/screenshots-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { Navbar } from "@/components/navbar";
import { LandingPageContent } from "@/components/landing/landing-page-content";

export default function HomePage() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "CertiPrep",
      "url": "https://certiprep.space",
      "logo": "https://certiprep.space/logo.png",
      "sameAs": []
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "CertiPrep - Master IT Certifications",
      "url": "https://certiprep.space",
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://certiprep.space/search?q={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    }
  ];

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <LandingPageContent />
    </div>
  );
}

