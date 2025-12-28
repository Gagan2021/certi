import { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/navbar";
import { Zap, BookOpen, TrendingUp, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Upcoming Features - Certification Practice Platform",
  description: "Exciting new features coming soon to enhance your learning experience",
};

const upcomingFeatures = [
  {
    title: "AI-Powered Study Plans",
    description:
      "Generate personalized study roadmaps based on your exam date, available study time, and weak concepts. Get daily breakdowns with specific topics and mock tests.",
    icon: Sparkles,
    status: "In Development",
    eta: "Coming Soon",
    benefits: [
      "Personalized learning paths",
      "Daily task breakdown",
      "Adaptive difficulty",
      "Progress tracking",
    ],
  },
  {
    title: "Advanced Analytics Dashboard",
    description:
      "Comprehensive performance analytics with visualizations, weakness heatmaps, trend analysis, and peer comparisons.",
    icon: TrendingUp,
    status: "In Development",
    eta: "Coming Soon",
    benefits: [
      "Performance charts",
      "Weakness heatmaps",
      "Trend analysis",
      "Peer comparison",
    ],
  },
  {
    title: "Real-time Leaderboards",
    description:
      "Live leaderboard updates with real-time notifications as you climb the rankings. Compete with other learners globally.",
    icon: Zap,
    status: "Planned",
    eta: "Q1 2026",
    benefits: [
      "Live rankings",
      "Real-time updates",
      "Global competition",
      "Achievement badges",
    ],
  },
  {
    title: "Mobile App",
    description:
      "Practice on the go with our native mobile applications for iOS and Android. Sync your progress across all devices.",
    icon: BookOpen,
    status: "Planned",
    eta: "Q2 2026",
    benefits: [
      "iOS & Android apps",
      "Offline mode",
      "Push notifications",
      "Cross-device sync",
    ],
  },
];

export default function UpcomingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12">
        <div className="space-y-12">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold">Upcoming Features</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              We're constantly working to enhance your learning experience. Here's what's coming next!
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {upcomingFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="overflow-hidden hover:shadow-lg transition">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <Icon className="h-8 w-8 text-primary" />
                      <Badge variant="outline">{feature.status}</Badge>
                    </div>
                    <CardTitle>{feature.title}</CardTitle>
                    <CardDescription className="text-xs font-medium text-primary">
                      {feature.eta}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground">Key Benefits:</p>
                      <ul className="space-y-1">
                        {feature.benefits.map((benefit, i) => (
                          <li key={i} className="text-sm text-muted-foreground flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {benefit}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle>Stay Updated</CardTitle>
              <CardDescription>
                We're committed to continuously improving the platform. Check back regularly for updates!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Have a feature request? We'd love to hear from you. Contact us at{" "}
                <a href="mailto:chaudharygagn661@gmail.com" className="text-primary hover:underline">
                  chaudharygagan661@gmail.com
                </a>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
