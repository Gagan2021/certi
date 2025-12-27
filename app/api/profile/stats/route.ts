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

    const userId = session.user.id;

    // Get comprehensive user statistics
    const [
      user,
      totalAttempts,
      completedAttempts,
      averageScore,
      totalTimeSpent,
      certificationProgress,
      recentActivity,
      topPerformingTopics,
      weakestConcepts,
      streakHistory,
      monthlyProgress,
    ] = await Promise.all([
      // Basic user info
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          xp: true,
          level: true,
          currentStreak: true,
          longestStreak: true,
          lastActiveDate: true,
          createdAt: true,
        },
      }),

      // Total attempts
      prisma.attempt.count({
        where: { userId },
      }),

      // Completed attempts
      prisma.attempt.count({
        where: { userId, isCompleted: true },
      }),

      // Average score
      prisma.attempt.aggregate({
        where: { userId, isCompleted: true },
        _avg: { score: true },
      }),

      // Total time spent (in minutes)
      prisma.attempt.aggregate({
        where: { userId, isCompleted: true, timeTaken: { not: null } },
        _sum: { timeTaken: true },
      }),

      // Certification progress
      prisma.userCertification.findMany({
        where: { userId, isActive: true },
        include: {
          certification: {
            select: {
              id: true,
              name: true,
              slug: true,
              imageUrl: true,
            },
          },
        },
      }),

      // Recent activity (last 10 attempts)
      prisma.attempt.findMany({
        where: { userId, isCompleted: true },
        select: {
          id: true,
          type: true,
          score: true,
          totalQuestions: true,
          correctCount: true,
          completedAt: true,
        },
        orderBy: { completedAt: "desc" },
        take: 10,
      }),

      // Top performing topics
      prisma.$queryRaw`
        SELECT 
          t.id,
          t.name as "topicName",
          c.name as "certificationName",
          COUNT(qa.id) as "totalQuestions",
          SUM(CASE WHEN qa."isCorrect" THEN 1 ELSE 0 END) as "correctAnswers",
          ROUND(
            (SUM(CASE WHEN qa."isCorrect" THEN 1 ELSE 0 END)::float / COUNT(qa.id)) * 100, 
            2
          ) as "accuracy"
        FROM "topics" t
        JOIN "certifications" c ON t."certificationId" = c.id
        JOIN "questions" q ON q."topicId" = t.id
        JOIN "question_attempts" qa ON qa."questionId" = q.id
        JOIN "attempts" a ON a.id = qa."attemptId"
        WHERE a."userId" = ${userId} AND a."isCompleted" = true
        GROUP BY t.id, t.name, c.name
        HAVING COUNT(qa.id) >= 5
        ORDER BY "accuracy" DESC
        LIMIT 5
      `,

      // Weakest concepts
      prisma.weakConceptStats.findMany({
        where: {
          userId,
          attemptCount: { gte: 3 },
        },
        include: {
          concept: {
            include: {
              topic: {
                include: {
                  certification: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: [
          { confusionCount: "desc" },
          { attemptCount: "desc" },
        ],
        take: 5,
      }),

      // Streak history (last 30 days)
      prisma.$queryRaw`
        SELECT 
          DATE(a."completedAt") as date,
          COUNT(a.id) as "attemptCount"
        FROM "attempts" a
        WHERE a."userId" = ${userId} 
          AND a."isCompleted" = true
          AND a."completedAt" >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(a."completedAt")
        ORDER BY date DESC
      `,

      // Monthly progress (last 6 months)
      prisma.$queryRaw`
        SELECT 
          DATE_TRUNC('month', a."completedAt") as month,
          COUNT(a.id) as "attemptCount",
          AVG(a.score) as "avgScore",
          SUM(a."totalQuestions") as "totalQuestions",
          SUM(a."correctCount") as "correctAnswers"
        FROM "attempts" a
        WHERE a."userId" = ${userId} 
          AND a."isCompleted" = true
          AND a."completedAt" >= NOW() - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', a."completedAt")
        ORDER BY month DESC
      `,
    ]);

    // Calculate additional metrics
    const accuracyPercentage = averageScore._avg.score || 0;
    const totalTimeInHours = Math.round(((totalTimeSpent._sum.timeTaken || 0) / 3600) * 10) / 10;
    const averageTimePerAttempt = completedAttempts > 0 
      ? Math.round(((totalTimeSpent._sum.timeTaken || 0) / completedAttempts / 60) * 10) / 10 
      : 0;

    // Calculate level progress
    const currentLevelXP = user?.level ? Math.pow(user.level, 2) * 100 : 0;
    const nextLevelXP = user?.level ? Math.pow(user.level + 1, 2) * 100 : 100;
    const levelProgress = user?.xp ? ((user.xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100 : 0;

    const stats = {
      overview: {
        xp: user?.xp || 0,
        level: user?.level || 1,
        levelProgress: Math.max(0, Math.min(100, levelProgress)),
        currentStreak: user?.currentStreak || 0,
        longestStreak: user?.longestStreak || 0,
        memberSince: user?.createdAt,
        lastActive: user?.lastActiveDate,
      },
      performance: {
        totalAttempts,
        completedAttempts,
        accuracyPercentage: Math.round(accuracyPercentage * 100) / 100,
        totalTimeSpent: totalTimeInHours,
        averageTimePerAttempt,
      },
      certifications: certificationProgress.map(cp => ({
        id: cp.certification.id,
        name: cp.certification.name,
        slug: cp.certification.slug,
        imageUrl: cp.certification.imageUrl,
        startedAt: cp.startedAt,
        targetDate: cp.targetDate,
        isActive: cp.isActive,
      })),
      recentActivity,
      topPerformingTopics,
      weakestConcepts: weakestConcepts.map(wc => ({
        conceptId: wc.conceptId,
        conceptName: wc.concept.name,
        topicName: wc.concept.topic.name,
        certificationName: wc.concept.topic.certification.name,
        accuracy: wc.correctCount > 0 ? Math.round((wc.correctCount / wc.attemptCount) * 100) : 0,
        attemptCount: wc.attemptCount,
        confusionCount: wc.confusionCount,
      })),
      trends: {
        streakHistory,
        monthlyProgress,
      },
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error("Error fetching profile stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile statistics" },
      { status: 500 }
    );
  }
}