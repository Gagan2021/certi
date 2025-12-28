import { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navbar } from "@/components/navbar";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { BarChart3, Target, Clock, TrendingUp, BookOpen, Award, CheckCircle2, AlertCircle, User } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Dashboard - Your Learning Overview",
  description: "View your progress, recent activity, and performance metrics",
};

export default async function DashboardPage() {
  const session = await requireAuth("/dashboard");

  // Fetch UserAnalytics
  const userAnalytics = await prisma.userAnalytics.findUnique({
    where: { userId: session.user.id },
  });

  // Get recent attempts
  const recentAttempts = await prisma.attempt.findMany({
    where: {
      userId: session.user.id,
      isCompleted: true,
    },
    orderBy: {
      startedAt: "desc",
    },
    take: 5,
    include: {
      questionAttempts: {
        take: 1,
      },
    },
  });

  const weakConceptIds =
    userAnalytics?.weakConcepts && Array.isArray(userAnalytics.weakConcepts)
      ? (userAnalytics.weakConcepts as string[])
      : [];

  const weakConcepts = await prisma.concept.findMany({
    where: {
      id: { in: weakConceptIds }
    },
    select: {
      id: true,
      name: true
    }
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="container py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Welcome Section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-600">{session.user.name?.split(" ")[0] || "Scholar"}</span>!
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              You're on track! Here's your learning overview for today.
            </p>
          </div>
          <div className="flex gap-3">
            <Button className="shadow-lg shadow-primary/20" asChild>
              <Link href="/certifications">Start Practice</Link>
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatsCard
            title="Average Accuracy"
            value={userAnalytics ? `${Math.round((userAnalytics.overallAccuracy ?? 0) * 100)}%` : "0%"}
            icon={<Target className="h-5 w-5 text-blue-500" />}
            description="Across all quizzes"
            trend="+2.5% this week" // Placeholder trend
          />
          <StatsCard
            title="Total Attempts"
            value={userAnalytics?.totalAttempts || 0}
            icon={<BookOpen className="h-5 w-5 text-purple-500" />}
            description="Practice sessions completed"
          />
          <StatsCard
            title="Weak Concepts"
            value={weakConcepts.length}
            icon={<TrendingUp className="h-5 w-5 text-orange-500" />}
            description="Areas to focus on"
          />
          <StatsCard
            title="Avg. Time/Question"
            value={userAnalytics?.avgTime ? `${Math.floor(userAnalytics.avgTime / 60)}m ${Math.floor(userAnalytics.avgTime % 60)}s` : "0s"}
            icon={<Clock className="h-5 w-5 text-green-500" />}
            description="Speed tracking"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">

            {/* Continue Learning & Actions */}
            <div className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" /> Continue Learning
              </h2>
              <div className="grid md:grid-cols-2 gap-4">

                {/* Dynamic Resume Card */}
                {recentAttempts.length > 0 && recentAttempts[0].certificationId ? (
                  // We need to fetch the certification details. Since we can't easily do it inside the map without N+1 or changing the top query, 
                  // let's assume we can fetch it above or just use a generic 'Resume Last Session' if we don't want to complicate the query right now.
                  // BETTER: Let's fetch the certification for the last attempt in the main component body.
                  <ResumeCard userId={session.user.id} />
                ) : (
                  <Link href="/certifications" className="group">
                    <Card className="h-full hover:shadow-md transition-shadow border-l-4 border-l-primary cursor-pointer group-hover:bg-muted/50">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">Start Your First Certification</CardTitle>
                        <CardDescription>Browse our catalog</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm mt-2">
                          <span className="text-muted-foreground">0 Modules Started</span>
                          <span className="font-medium text-primary">Explore &rarr;</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )}

                {/* Generic Mock Exams Card */}
                <Link href="/mock-tests" className="group">
                  <Card className="h-full hover:shadow-md transition-shadow border-l-4 border-l-orange-500 cursor-pointer group-hover:bg-muted/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Mock Exams</CardTitle>
                      <CardDescription>Full-length simulations</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm mt-2">
                        <span className="text-muted-foreground">Practice real scenarios</span>
                        <span className="font-medium text-orange-600">View All &rarr;</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            </div>

            {/* Recent Activity */}
            <Card className="border-none shadow-md">
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Your latest performance history</CardDescription>
              </CardHeader>
              <CardContent>
                {recentAttempts.length > 0 ? (
                  <div className="space-y-4">
                    {recentAttempts.map((attempt) => {
                      const score = attempt.score ?? 0;
                      return (
                        <div key={attempt.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-full ${score >= 70 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {score >= 70 ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                            </div>
                            <div>
                              <p className="font-semibold capitalize text-sm md:text-base">{attempt.type.replace(/_/g, " ")}</p>
                              <p className="text-xs text-muted-foreground">{new Date(attempt.startedAt).toLocaleDateString()} • {attempt.totalQuestions} Questions</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`text-lg font-bold ${score >= 70 ? 'text-green-600' : 'text-red-500'}`}>
                              {Math.round(score)}%
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <p className="text-muted-foreground">No recent activity found.</p>
                    <Button variant="link" asChild><Link href="/certifications">Take a test</Link></Button>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Sidebar */}
          <div className="space-y-8">

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <QuickActionTile icon={<BookOpen className="w-5 h-5" />} label="Mock Exams" href="/mock-tests" />
                <QuickActionTile icon={<BarChart3 className="w-5 h-5" />} label="My Analytics" href="/analytics" />
                <QuickActionTile icon={<Award className="w-5 h-5" />} label="Certificates" href="/dashboard/certificates" />
                <QuickActionTile icon={<User className="w-5 h-5" />} label="Profile" href="/profile" />
              </CardContent>
            </Card>

            {/* Weak Topics */}
            {weakConcepts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="w-5 h-5 text-red-500" /> Improvement Areas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {weakConcepts.slice(0, 5).map((concept, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium truncate max-w-[180px]" title={concept.name}>{concept.name}</span>
                        <span className="text-muted-foreground text-xs">Needs Focus</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-red-400 rounded-full w-[30%]"></div>
                      </div>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" className="w-full text-xs" asChild>
                    <Link href="/analytics">View Full Report</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

function StatsCard({ title, value, icon, description, trend }: { title: string, value: string | number, icon: React.ReactNode, description: string, trend?: string }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {description}
        </p>
      </CardContent>
    </Card>
  )
}

function QuickActionTile({ icon, label, href }: { icon: React.ReactNode, label: string, href: string }) {
  return (
    <Link href={href} className="flex flex-col items-center justify-center p-4 bg-muted/50 hover:bg-muted rounded-lg border transition-colors text-center gap-2">
      <div className="bg-background p-2 rounded-full shadow-sm">{icon}</div>
      <span className="text-xs font-medium">{label}</span>
    </Link>
  )
}

async function ResumeCard({ userId }: { userId: string }) {
  const lastAttempt = await prisma.attempt.findFirst({
    where: { userId, certificationId: { not: null } },
    orderBy: { startedAt: "desc" },
    include: { certification: true }
  });

  if (!lastAttempt || !lastAttempt.certification) {
    // Fallback
    return (
      <Link href="/certifications" className="group">
        <Card className="h-full hover:shadow-md transition-shadow border-l-4 border-l-primary cursor-pointer group-hover:bg-muted/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Start Your First Certification</CardTitle>
            <CardDescription>Browse our catalog</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-sm mt-2">
              <span className="text-muted-foreground">0 Modules Started</span>
              <span className="font-medium text-primary">Explore &rarr;</span>
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  }

  const cert = lastAttempt.certification;

  return (
    <Link href={`/certifications/${cert.slug}`} className="group">
      <Card className="h-full hover:shadow-md transition-shadow border-l-4 border-l-primary cursor-pointer group-hover:bg-muted/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base truncate" title={cert.name}>{cert.name}</CardTitle>
          <CardDescription>Resume your learning</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-sm mt-2">
            <span className="text-muted-foreground">Last active: {new Date(lastAttempt.startedAt).toLocaleDateString()}</span>
            <span className="font-medium text-primary">Resume &rarr;</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

