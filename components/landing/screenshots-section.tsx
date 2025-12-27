import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileQuestion, BarChart3, Target } from "lucide-react";
import { MCQPreview } from "@/components/svgs/mcq-preview";
import { AnalyticsPreview } from "@/components/svgs/analytics-preview";
import { WeaknessPreview } from "@/components/svgs/weakness-preview";

export function ScreenshotsSection() {
  return (
    <section className="container py-24 bg-muted/50">
      <div className="text-center space-y-4 mb-12">
        <h2 className="text-3xl md:text-4xl font-bold">See It In Action</h2>
        <p className="text-muted-foreground text-lg">
          Beautiful, intuitive interface designed for focused learning
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <FileQuestion className="h-10 w-10 text-primary mb-4" />
            <CardTitle>MCQ Interface</CardTitle>
            <CardDescription>Clean, distraction-free question interface</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video rounded-lg overflow-hidden border border-border">
              <MCQPreview />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <BarChart3 className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Analytics Dashboard</CardTitle>
            <CardDescription>Track your progress with detailed insights</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video rounded-lg overflow-hidden border border-border">
              <AnalyticsPreview />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Target className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Weak Concepts</CardTitle>
            <CardDescription>Identify and focus on areas that need improvement</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video rounded-lg overflow-hidden border border-border">
              <WeaknessPreview />
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

