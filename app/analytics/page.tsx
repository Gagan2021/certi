import { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navbar } from "@/components/navbar";
import { BarChart3, Target, Clock, TrendingUp, Trophy } from "lucide-react";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { MockAttemptsList } from "@/components/analytics/mock-attempts-list";

// Inline type definitions (to avoid @prisma/client import issues)
interface QuestionOptionType {
  id: string;
  text: string;
  isCorrect: boolean;
  order: number;
}

interface QuestionAttemptType {
  id: string;
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
  question: {
    id: string;
    question: string;
    explanation: string | null;
    options: QuestionOptionType[];
  };
}

interface AttemptType {
  id: string;
  type: string;
  score: number | null;
  correctCount: number;
  totalQuestions: number;
  timeTaken: number | null;
  startedAt: Date;
  completedAt: Date | null;
  isPassed: boolean;
  mockTestId: string | null;
  mockTest: { id: string; name: string } | null;
  certification: { id: string; name: string; slug: string } | null;
  questionAttempts: QuestionAttemptType[];
}

interface WeakConceptStatsType {
  conceptId: string;
  attemptCount: number;
  correctCount: number;
  concept: { name: string };
}

interface WeakConceptFormatted {
  conceptId: string;
  conceptName: string;
  accuracy: number;
}

// Simplified attempt type for recent history (without relations)
interface SimpleAttemptType {
  id: string;
  type: string;
  score: number | null;
  correctCount: number;
  totalQuestions: number;
  startedAt: Date;
}

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Analytics Dashboard - Track Your Progress",
  description: "View detailed analytics including topic accuracy, concept mastery, time analytics, mock test history, and weakness heatmaps",
};

export default async function AnalyticsPage() {
  const session = await requireAuth("/analytics");

  const userAnalytics = await prisma.userAnalytics.findUnique({
    where: { userId: session.user.id },
  });

  // Fetch all attempts (for recent history)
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

  // Fetch mock test attempts specifically with full details
  const mockTestAttempts = await prisma.attempt.findMany({
    where: {
      userId: session.user.id,
      type: "mock_test",
      isCompleted: true,
    },
    include: {
      mockTest: {
        select: {
          id: true,
          name: true,
        },
      },
      certification: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      questionAttempts: {
        include: {
          question: {
            select: {
              id: true,
              question: true,
              explanation: true,
              options: {
                orderBy: { order: "asc" },
              },
            },
          },
        },
      },
    },
    orderBy: {
      startedAt: "desc",
    },
    take: 50, // Last 50 mock tests
  });

  // Count total mock attempts
  const totalMockAttempts = await prisma.attempt.count({
    where: {
      userId: session.user.id,
      type: "mock_test",
      isCompleted: true,
    },
  });

  // Transform mock attempts for the component
  const mockAttemptsFormatted = (mockTestAttempts as AttemptType[]).map((attempt: AttemptType) => ({
    id: attempt.id,
    mockTestId: attempt.mockTestId,
    mockTestName: attempt.mockTest?.name || null,
    certificationName: attempt.certification?.name || "Unknown Certification",
    certificationSlug: attempt.certification?.slug || "",
    score: attempt.score || 0,
    correctCount: attempt.correctCount,
    totalQuestions: attempt.totalQuestions,
    timeTaken: attempt.timeTaken,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
    isPassed: attempt.isPassed,
    questionAttempts: attempt.questionAttempts.map((qa: QuestionAttemptType) => {
      const correctOption = qa.question.options.find((o: QuestionOptionType) => o.isCorrect);
      const selectedOption = qa.question.options.find((o: QuestionOptionType) => o.id === qa.selectedOptionId);

      return {
        id: qa.id,
        questionId: qa.questionId,
        questionText: qa.question.question,
        selectedOptionId: qa.selectedOptionId,
        selectedOptionText: selectedOption?.text || null,
        correctOptionText: correctOption?.text || "",
        isCorrect: qa.isCorrect,
        isSkipped: !qa.selectedOptionId,
        explanation: qa.question.explanation,
        options: qa.question.options.map((o: QuestionOptionType) => ({
          id: o.id,
          text: o.text,
          isCorrect: o.isCorrect,
          order: o.order,
        })),
      };
    }),
  }));

  const weakConceptStats = await prisma.weakConceptStats.findMany({
    where: {
      userId: session.user.id,
      attemptCount: { gte: 1 },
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

  const weakConcepts: WeakConceptFormatted[] = (weakConceptStats as WeakConceptStatsType[])
    .filter((wcs: WeakConceptStatsType) => {
      const accuracy = wcs.attemptCount > 0 ? wcs.correctCount / wcs.attemptCount : 0;
      return accuracy < 0.6;
    })
    .map((wcs: WeakConceptStatsType) => ({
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
              Track your progress, identify weaknesses, view mock test results, and monitor your improvement over time
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6">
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
                <p className="text-sm text-muted-foreground mt-2">All attempts</p>
              </CardContent>
            </Card>

            {/* New Mock Tests Card */}
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader>
                <Trophy className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Mock Tests</CardTitle>
                <CardDescription>Full exam simulations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">{totalMockAttempts}</div>
                <p className="text-sm text-muted-foreground mt-2">Mocks attempted</p>
              </CardContent>
            </Card>
          </div>

          {/* Weakness Heatmap */}
          <Card>
            <CardHeader>
              <CardTitle>Weakness Heatmap</CardTitle>
              <CardDescription>Visual representation of your weak areas</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                {weakConcepts.length > 0 ? (
                  <div className="space-y-2 w-full p-4">
                    {weakConcepts.slice(0, 5).map((wc: WeakConceptFormatted) => (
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

          {/* Mock Test Attempts with Full Results */}
          <MockAttemptsList
            attempts={mockAttemptsFormatted}
            totalMockAttempts={totalMockAttempts}
          />

          {/* Recent Practice History */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Practice History</CardTitle>
              <CardDescription>Your recent practice sessions (all types)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentAttempts.length > 0 ? (
                  recentAttempts.map((attempt: SimpleAttemptType) => (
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
