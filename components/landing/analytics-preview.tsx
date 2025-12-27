"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Target, TrendingUp } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function AnalyticsPreview() {
  return (
    <section className="container py-24 bg-muted/50">
      <div className="text-center space-y-4 mb-12">
        <h2 className="text-3xl md:text-4xl font-bold">Your Performance Dashboard</h2>
        <p className="text-muted-foreground text-lg">
          Track your progress and identify areas for improvement
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <BarChart3 className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Topic Accuracy</CardTitle>
            <CardDescription>View your performance by topic</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild className="w-full">
              <Link href="/analytics">View Analytics</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Target className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Weak Concepts</CardTitle>
            <CardDescription>Focus on areas needing improvement</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild className="w-full">
              <Link href="/analytics">View Weak Concepts</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <TrendingUp className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Progress Tracking</CardTitle>
            <CardDescription>Monitor your improvement over time</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild className="w-full">
              <Link href="/dashboard">View Dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

