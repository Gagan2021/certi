import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin role
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const adminUser = await prisma.adminUser.findUnique({
      where: { email: session.user.email || "" },
    });

    if (!adminUser || adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    // Get comprehensive admin dashboard statistics
    const [
      totalUsers,
      totalCertifications,
      totalTopics,
      totalQuestions,
      totalAttempts,
      recentUsers,
      recentAttempts,
      systemStats,
      popularCertifications,
      userActivity,
      questionsByDifficulty,
      weeklyStats,
    ] = await Promise.all([
      // Total counts
      prisma.user.count(),
      prisma.certification.count(),
      prisma.topic.count(),
      prisma.question.count(),
      prisma.attempt.count({ where: { isCompleted: true } }),

      // Recent users (last 10)
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          username: true,
          xp: true,
          level: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),

      // Recent attempts (last 20)
      prisma.attempt.findMany({
        where: { isCompleted: true },
        include: {
          user: {
            select: {
              name: true,
              username: true,
            },
          },
        },
        orderBy: { completedAt: "desc" },
        take: 20,
      }),

      // System statistics
      prisma.$queryRaw`
        SELECT 
          (SELECT COUNT(*) FROM users WHERE "createdAt" >= NOW() - INTERVAL '7 days') as "newUsersThisWeek",
          (SELECT COUNT(*) FROM attempts WHERE "isCompleted" = true AND "completedAt" >= NOW() - INTERVAL '7 days') as "attemptsThisWeek",
          (SELECT COUNT(*) FROM questions WHERE "createdAt" >= NOW() - INTERVAL '7 days') as "questionsThisWeek",
          (SELECT AVG(score) FROM attempts WHERE "isCompleted" = true AND "completedAt" >= NOW() - INTERVAL '30 days') as "avgScoreThisMonth"
      `,

      // Popular certifications
      prisma.$queryRaw`
        SELECT 
          c.id,
          c.name,
          c.slug,
          COUNT(uc."userId") as "enrolledUsers",
          COUNT(a.id) as "totalAttempts",
          AVG(a.score) as "avgScore"
        FROM certifications c
        LEFT JOIN "user_certifications" uc ON c.id = uc."certificationId" AND uc."isActive" = true
        LEFT JOIN attempts a ON c.id = a."certificationId" AND a."isCompleted" = true
        GROUP BY c.id, c.name, c.slug
        ORDER BY "enrolledUsers" DESC, "totalAttempts" DESC
        LIMIT 10
      `,

      // User activity (last 30 days)
      prisma.$queryRaw`
        SELECT 
          DATE(a."completedAt") as date,
          COUNT(DISTINCT a."userId") as "activeUsers",
          COUNT(a.id) as "totalAttempts",
          AVG(a.score) as "avgScore"
        FROM attempts a
        WHERE a."isCompleted" = true 
          AND a."completedAt" >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(a."completedAt")
        ORDER BY date DESC
      `,

      // Questions by difficulty
      prisma.question.groupBy({
        by: ['difficulty'],
        _count: { id: true },
      }),

      // Weekly statistics comparison
      prisma.$queryRaw`
        SELECT 
          'thisWeek' as period,
          COUNT(DISTINCT u.id) as users,
          COUNT(DISTINCT a.id) as attempts,
          COUNT(DISTINCT q.id) as questions
        FROM users u
        FULL OUTER JOIN attempts a ON u.id = a."userId" AND a."completedAt" >= NOW() - INTERVAL '7 days'
        FULL OUTER JOIN questions q ON q."createdAt" >= NOW() - INTERVAL '7 days'
        WHERE u."createdAt" >= NOW() - INTERVAL '7 days'
        
        UNION ALL
        
        SELECT 
          'lastWeek' as period,
          COUNT(DISTINCT u.id) as users,
          COUNT(DISTINCT a.id) as attempts,
          COUNT(DISTINCT q.id) as questions
        FROM users u
        FULL OUTER JOIN attempts a ON u.id = a."userId" AND a."completedAt" >= NOW() - INTERVAL '14 days' AND a."completedAt" < NOW() - INTERVAL '7 days'
        FULL OUTER JOIN questions q ON q."createdAt" >= NOW() - INTERVAL '14 days' AND q."createdAt" < NOW() - INTERVAL '7 days'
        WHERE u."createdAt" >= NOW() - INTERVAL '14 days' AND u."createdAt" < NOW() - INTERVAL '7 days'
      `,
    ]);

    // Process weekly stats for comparison
    const thisWeek = (weeklyStats as any[]).find(s => s.period === 'thisWeek') || { users: 0, attempts: 0, questions: 0 };
    const lastWeek = (weeklyStats as any[]).find(s => s.period === 'lastWeek') || { users: 0, attempts: 0, questions: 0 };

    const calculateGrowth = (current: number, previous: number) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    const dashboardData = {
      overview: {
        totalUsers,
        totalCertifications,
        totalTopics,
        totalQuestions,
        totalAttempts,
        systemHealth: "healthy", // Could be calculated based on error rates, etc.
      },
      
      growth: {
        users: {
          thisWeek: thisWeek.users,
          lastWeek: lastWeek.users,
          growth: calculateGrowth(thisWeek.users, lastWeek.users),
        },
        attempts: {
          thisWeek: thisWeek.attempts,
          lastWeek: lastWeek.attempts,
          growth: calculateGrowth(thisWeek.attempts, lastWeek.attempts),
        },
        questions: {
          thisWeek: thisWeek.questions,
          lastWeek: lastWeek.questions,
          growth: calculateGrowth(thisWeek.questions, lastWeek.questions),
        },
      },

      recentActivity: {
        users: recentUsers,
        attempts: recentAttempts.map(attempt => ({
          id: attempt.id,
          type: attempt.type,
          score: attempt.score,
          userName: attempt.user.name || attempt.user.username,
          completedAt: attempt.completedAt,
        })),
      },

      analytics: {
        popularCertifications,
        userActivity,
        questionsByDifficulty: questionsByDifficulty.map(item => ({
          difficulty: item.difficulty,
          count: item._count.id,
        })),
        systemStats: (systemStats as any[])[0] || {},
      },
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Error fetching admin dashboard:", error);
    return NextResponse.json(
      { error: "Failed to fetch admin dashboard data" },
      { status: 500 }
    );
  }
}