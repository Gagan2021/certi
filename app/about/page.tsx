import { Navbar } from "@/components/navbar";
import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Target, Zap, BarChart3 } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: {
    default: "About Us - CertiPrep",
    template: "%s | CertiPrep"
  },
  description: "Learn about CertiPrep and our mission to help you master IT certifications.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4">About CertiPrep</h1>
            <p className="text-muted-foreground text-lg">
              Empowering IT professionals to master certifications through AI-powered practice and adaptive learning.
            </p>
          </div>

          <Card>
            <CardContent className="py-8">
              <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
              <p className="text-muted-foreground mb-6">
                We believe that everyone should have access to high-quality certification exam preparation. Our platform combines AI-powered question generation, adaptive learning algorithms, and comprehensive analytics to help you succeed.
              </p>

              <div className="grid md:grid-cols-2 gap-6 mt-8">
                <div className="space-y-2">
                  <BookOpen className="h-8 w-8 text-primary mb-2" />
                  <h3 className="font-semibold">Comprehensive Coverage</h3>
                  <p className="text-sm text-muted-foreground">
                    Practice questions covering all major IT certifications including AWS, Azure, Kubernetes, and more.
                  </p>
                </div>

                <div className="space-y-2">
                  <Target className="h-8 w-8 text-primary mb-2" />
                  <h3 className="font-semibold">Adaptive Learning</h3>
                  <p className="text-sm text-muted-foreground">
                    Our AI adapts to your learning pace, focusing on areas where you need the most improvement.
                  </p>
                </div>

                <div className="space-y-2">
                  <Zap className="h-8 w-8 text-primary mb-2" />
                  <h3 className="font-semibold">AI-Powered</h3>
                  <p className="text-sm text-muted-foreground">
                    Leveraging cutting-edge AI to generate realistic exam questions and personalized study plans.
                  </p>
                </div>

                <div className="space-y-2">
                  <BarChart3 className="h-8 w-8 text-primary mb-2" />
                  <h3 className="font-semibold">Detailed Analytics</h3>
                  <p className="text-sm text-muted-foreground">
                    Track your progress with comprehensive analytics and identify your weak areas.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-8">
              <h2 className="text-2xl font-semibold mb-4">Get Started</h2>
              <p className="text-muted-foreground">
                Ready to start your certification journey?{" "}
                <Link href="/certifications" className="text-primary hover:underline">
                  Browse our certifications
                </Link>{" "}
                or{" "}
                <Link href="/register" className="text-primary hover:underline">
                  create an account
                </Link>{" "}
                to begin practicing today.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

