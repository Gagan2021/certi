import { StartPracticeButton } from "@/components/auth/start-practice-button";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play } from "lucide-react";
import { HeroIllustration } from "@/components/svgs/hero-illustration";

export function HeroSection() {
  return (
    <section className="container py-24 md:py-32">
      <div className="grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8">
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
              Crack Any IT Certification with{" "}
              <span className="text-primary">AI-Powered Practice Tests</span>
            </h1>
            <p className="text-xl text-muted-foreground">
              Topic-wise practice • Full mock exams • Adaptive retests
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <StartPracticeButton href="/certifications" size="lg">
              Start Free Practice
            </StartPracticeButton>
            <StartPracticeButton href="/certifications" variant="outline" size="lg">
              <Play className="mr-2 h-4 w-4" />
              Try a Mock Test
            </StartPracticeButton>
          </div>

          <div className="flex items-center gap-8 text-sm text-muted-foreground">
            <div>
              <div className="text-2xl font-bold text-foreground">10K+</div>
              <div>Practice Questions</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground">50+</div>
              <div>Certifications</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-foreground">5K+</div>
              <div>Active Users</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="aspect-video rounded-lg border bg-gradient-to-br from-primary/5 to-primary/10 p-8 shadow-2xl">
            <HeroIllustration />
          </div>
        </div>
      </div>
    </section>
  );
}

