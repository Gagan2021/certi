import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BookOpen,
  FileText,
  BarChart3,
  Sparkles,
  Calendar,
  Trophy,
  Flame,
} from "lucide-react";

export function FeaturesGrid() {
  const features = [
    {
      icon: BookOpen,
      title: "Topic Practice",
      description: "Practice by topic with Basic, Standard, Advanced, or Custom sets",
    },
    {
      icon: FileText,
      title: "Mock Tests",
      description: "Full-length timed exams with real exam simulation",
    },
    {
      icon: BarChart3,
      title: "Analytics",
      description: "Track accuracy, time, and weakness heatmaps",
    },
    {
      icon: Sparkles,
      title: "AI Explanations",
      description: "Get detailed explanations for every question",
    },
    {
      icon: Calendar,
      title: "Study Plan",
      description: "AI-generated personalized study roadmap",
    },
    {
      icon: Trophy,
      title: "Leaderboard",
      description: "Compete daily, weekly, and monthly",
    },
    {
      icon: Flame,
      title: "Streaks",
      description: "Build daily quiz streaks and earn XP",
    },
  ];

  return (
    <section className="container py-24">
      <div className="text-center space-y-4 mb-12">
        <h2 className="text-3xl md:text-4xl font-bold">Everything You Need to Succeed</h2>
        <p className="text-muted-foreground text-lg">
          Comprehensive features designed to help you pass your certification exam
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <Card key={feature.title}>
              <CardHeader>
                <Icon className="h-10 w-10 text-primary mb-4" />
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

