import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const certificationId = searchParams.get("certificationId");
    const period = searchParams.get("period") || "all"; // all, week, month

    const userId = session.user.id;

    // Calculate period start date
    let periodStart: Date | undefined;
    if (period === "week") {
      periodStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === "month") {
      periodStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const where: any = { 
      userId, 
      isCompleted: true,
      ...(periodStart && { completedAt: { gte: periodStart } }),
      ...(certificationId && { certificationId }),
    };

    // Get basic stats
    const [
      totalAttempts,
      avgScore,
      totalTimeSpent,
      attemptsByType,
      recentAttempts,
    ] = await Promise.all([
      // Total attempts
      prisma.attempt.count({ where }),
      
      // Average score
      prisma.attempt.aggregate({
        where,
        _avg: { score: true },
      }),
      
      // Total time spent
      prisma.attempt.aggregate({
        where: { ...where, timeTaken: { not: null } },
        _sum: { timeTaken: true },
      }),
      
      // Attempts by type
      prisma.attempt.groupBy({
        by: ['type'],
        where,
        _count: { id: true },
        _avg: { score: true },
      }),
      
      // Recent attempts for trend
      prisma.attempt.findMany({
        where,
        select: {
          id: true,
          type: true,
          score: true,
          completedAt: true,
          totalQuestions: true,
          correctCount: true,
        },
        orderBy: { completedAt: "desc" },
        take: 10,
      }),
    ]);

    // Calculate accuracy by difficulty
    const accuracyByDifficulty = await prisma.$queryRaw`
      SELECT 
        q.difficulty,
        COUNT(qa.id) as "totalQuestions",
        SUM(CASE WHEN qa."isCorrect" THEN 1 ELSE 0 END) as "correctAnswers",
        ROUND(
          (SUM(CASE WHEN qa."isCorrect" THEN 1 ELSE 0 END)::float / COUNT(qa.id)) * 100, 
          2
        ) as "accuracy"
      FROM "question_attempts" qa
      JOIN "questions" q ON qa."questionId" = q.id
      JOIN "attempts" a ON a.id = qa."attemptId"
      WHERE a."userId" = ${userId} 
        AND a."isCompleted" = true
        ${certificationId ? `AND a."certificationId" = '${certificationId}'` : ''}
        ${periodStart ? `AND a."completedAt" >= '${periodStart.toISOString()}'` : ''}
      GROUP BY q.difficulty
      ORDER BY q.difficulty
    `;

    // Calculate performance trends (last 30 days)
    const performanceTrend = await prisma.$queryRaw`
      SELECT 
        DATE(a."completedAt") as date,
        COUNT(a.id) as "attemptCount",
        AVG(a.score) as "avgScore",
        SUM(a."totalQuestions") as "totalQuestions",
        SUM(a."correctCount") as "correctAnswers"
      FROM "attempts" a
      WHERE a."userId" = ${userId} 
        AND a."isCompleted" = true
        AND a."completedAt" >= NOW() - INTERVAL '30 days'
        ${certificationId ? `AND a."certificationId" = '${certificationId}'` : ''}
      GROUP BY DATE(a."completedAt")
      ORDER BY date DESC
      LIMIT 30
    `;

    // Calculate streak information
    const streakInfo = await calculateStreak(userId);

    const stats = {
      overview: {
        totalAttempts,
        averageScore: Math.round((avgScore._avg.score || 0) * 100) / 100,
        totalTimeSpent: Math.round((totalTimeSpent._sum.timeTaken || 0) / 60), // in minutes
        currentStreak: streakInfo.currentStreak,
        longestStreak: streakInfo.longestStreak,
      },
      byType: attemptsByType.map(item => ({
        type: item.type,
        count: item._count.id,
        averageScore: Math.round((item._avg.score || 0) * 100) / 100,
      })),
      byDifficulty: accuracyByDifficulty,
      trends: {
        recent: recentAttempts,
        daily: performanceTrend,
      },
      period: {
        type: period,
        startDate: periodStart,
        endDate: new Date(),
      },
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching attempt stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch attempt statistics" },
      { status: 500 }
    );
  }
}

async function calculateStreak(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { currentStreak: true, longestStreak: true },
    });

    return {
      currentStreak: user?.currentStreak || 0,
      longestStreak: user?.longestStreak || 0,
    };
  } catch (error) {
    return { currentStreak: 0, longestStreak: 0 };
  }
}