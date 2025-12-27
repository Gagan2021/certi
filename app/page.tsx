import { HeroSection } from "@/components/landing/hero-section";
import { PainPointsSection } from "@/components/landing/pain-points-section";
import { FeaturesGrid } from "@/components/landing/features-grid";
import { ScreenshotsSection } from "@/components/landing/screenshots-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { Navbar } from "@/components/navbar";
import { LandingPageContent } from "@/components/landing/landing-page-content";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <LandingPageContent />
    </div>
  );
}

