import { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navbar } from "@/components/navbar";
import { BarChart3, Target, Clock, TrendingUp } from "lucide-react";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Analytics Dashboard - Track Your Progress",
  description: "View detailed analytics including topic accuracy, concept mastery, time analytics, and weakness heatmaps",
};

export default async function AnalyticsPage() {
  const session = await requireAuth("/analytics");
  
  const userAnalytics = await prisma.userAnalytics.findUnique({
    where: { userId: session.user.id },
  });

  const recentAttempts = await prisma.attempt.findMany({
    where: {
      userId: session.user.id,
      isCompleted: true,
    },
    orderBy: {
      startedAt: "desc",
    },
    take: 10,
  });

  const weakConceptStats = await prisma.weakConceptStats.findMany({
    where: {
      userId: session.user.id,
      attemptCount: { gte: 3 },
    },
    include: {
      concept: {
        select: {
          name: true,
        },
      },
    },
    orderBy: [
      { confusionCount: "desc" },
      { attemptCount: "desc" },
    ],
    take: 10,
  });

  const weakConcepts = weakConceptStats
    .filter((wcs) => {
      const accuracy = wcs.attemptCount > 0 ? wcs.correctCount / wcs.attemptCount : 0;
      return accuracy < 0.6;
    })
    .map((wcs) => ({
      conceptId: wcs.conceptId,
      conceptName: wcs.concept.name,
      accuracy: wcs.attemptCount > 0 ? wcs.correctCount / wcs.attemptCount : 0,
    }));

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12">
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4">Analytics Dashboard</h1>
            <p className="text-muted-foreground">
              Track your progress, identify weaknesses, and monitor your improvement over time
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <BarChart3 className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Topic Accuracy</CardTitle>
                <CardDescription>Overall performance by topic</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {userAnalytics?.overallAccuracy !== null && userAnalytics?.overallAccuracy !== undefined
                    ? `${Math.round((userAnalytics.overallAccuracy as number) * 100)}%`
                    : "—"}
                </div>
                <p className="text-sm text-muted-foreground mt-2">Average accuracy</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Target className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Weak Concepts</CardTitle>
                <CardDescription>Areas needing improvement</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{weakConcepts.length}</div>
                <p className="text-sm text-muted-foreground mt-2">Concepts to review</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Clock className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Time Analytics</CardTitle>
                <CardDescription>Average time per question</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {userAnalytics?.avgTime !== null && userAnalytics?.avgTime !== undefined
                    ? `${Math.floor((userAnalytics.avgTime as number) / 60)}:${String(Math.floor((userAnalytics.avgTime as number) % 60)).padStart(2, "0")}`
                    : "—"}
                </div>
                <p className="text-sm text-muted-foreground mt-2">Minutes per question</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <TrendingUp className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Total Attempts</CardTitle>
                <CardDescription>Practice sessions completed</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{userAnalytics?.totalAttempts || 0}</div>
                <p className="text-sm text-muted-foreground mt-2">Attempts</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Weakness Heatmap</CardTitle>
              <CardDescription>Visual representation of your weak areas</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                {weakConcepts.length > 0 ? (
                  <div className="space-y-2 w-full p-4">
                    {weakConcepts.slice(0, 5).map((wc) => (
                      <div key={wc.conceptId} className="flex items-center justify-between p-2 bg-background rounded">
                        <span className="text-sm">{wc.conceptName}</span>
                        <span className="text-sm text-muted-foreground">
                          {Math.round(wc.accuracy * 100)}% accuracy
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No weak concepts identified yet</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mock Test History</CardTitle>
              <CardDescription>Your recent mock test attempts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentAttempts.length > 0 ? (
                  recentAttempts.map((attempt) => (
                    <div key={attempt.id} className="flex items-center justify-between p-3 bg-muted rounded">
                      <div>
                        <p className="font-medium capitalize">{attempt.type.replace("_", " ")}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(attempt.startedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                          <p className="font-semibold">
                            {attempt.score !== null && attempt.score !== undefined
                              ? `${Math.round(attempt.score)}%`
                              : "—"}
                          </p>
                        <p className="text-sm text-muted-foreground">
                          {attempt.correctCount}/{attempt.totalQuestions}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    No attempts yet. Start practicing to see your history here.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

