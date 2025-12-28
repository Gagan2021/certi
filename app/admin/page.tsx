import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { Users, BookOpen, HelpCircle, FileText, TrendingUp } from "lucide-react";

async function getDashboardStats() {
  const [
    totalUsers,
    totalCertifications,
    totalQuestions,
    totalAttempts,
    recentUsers,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.certification.count(),
    prisma.question.count(),
    prisma.attempt.count(),
    prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    }),
  ]);

  // Weekly activity
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklyAttempts = await prisma.attempt.count({
    where: {
      startedAt: {
        gte: weekAgo,
      },
    },
  });

  return {
    totalUsers,
    totalCertifications,
    totalQuestions,
    totalAttempts,
    weeklyAttempts,
    recentUsers,
  };
}

export default async function AdminDashboard() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-400">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Platform overview and daily metrics
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-white dark:bg-slate-900 px-4 py-2 rounded-full border shadow-sm">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
          System Operational
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Total Users", value: stats.totalUsers, label: "Active learners", icon: Users, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950" },
          { title: "Certifications", value: stats.totalCertifications, label: "Live paths", icon: BookOpen, color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950" },
          { title: "Questions Bank", value: stats.totalQuestions.toLocaleString(), label: "Total items", icon: HelpCircle, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950" },
          { title: "Weekly Activity", value: stats.weeklyAttempts, label: "Test attempts", icon: TrendingUp, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-950" },
        ].map((stat, i) => (
          <Card key={i} className="border-none shadow-md hover:shadow-lg transition-all duration-200 overflow-hidden relative group">
            <div className={`absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity ${stat.color}`}>
              <stat.icon className="w-24 h-24 -mr-8 -mt-8" />
            </div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 z-10 relative">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-full ${stat.bg}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent className="z-10 relative">
              <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                {stat.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="md:col-span-4 border-none shadow-md">
          <CardHeader>
            <CardTitle>Recent Registrations</CardTitle>
            <CardDescription>Latest users joining the platform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {stats.recentUsers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                  <Users className="h-12 w-12 mb-2 opacity-20" />
                  <p>No users yet</p>
                </div>
              ) : (
                stats.recentUsers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between group p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {user.name?.[0]?.toUpperCase() || "U"}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{user.name || "Anonymous"}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <div className="text-xs font-medium text-muted-foreground bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3 border-none shadow-md">
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Real-time platform metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20">
                    <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="text-sm font-medium">Total Revenue</span>
                </div>
                <span className="font-bold text-lg text-slate-900 dark:text-white">$0.00</span>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Database Status</span>
                  <span className="text-green-600 font-medium flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" /> Connected
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total Attempts</span>
                  <span className="font-medium">{stats.totalAttempts}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">AI Service</span>
                  <span className="text-green-600 font-medium">Operational</span>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t">
                <div className="text-xs text-muted-foreground text-center">
                  Last sync: {new Date().toLocaleTimeString()}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
