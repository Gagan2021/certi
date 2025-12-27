"use client";

import { useSession } from "next-auth/react";
import { HeroSection } from "@/components/landing/hero-section";
import { PainPointsSection } from "@/components/landing/pain-points-section";
import { FeaturesGrid } from "@/components/landing/features-grid";
import { ScreenshotsSection } from "@/components/landing/screenshots-section";
import { TestimonialsSection } from "@/components/landing/testimonials-section";
import { AnalyticsPreview } from "@/components/landing/analytics-preview";

export function LandingPageContent() {
  const { data: session } = useSession();

  return (
    <>
      <HeroSection />
      <PainPointsSection />
      <FeaturesGrid />
      <ScreenshotsSection />
      {session?.user && <AnalyticsPreview />}
      <TestimonialsSection />
    </>
  );
}

