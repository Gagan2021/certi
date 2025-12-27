import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTopWeakConcepts } from "@/lib/weak-concepts";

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

    // Get user analytics
    const [
      userAnalytics,
      totalAttempts,
      recentAttempts,
      weakConcepts,
      certificationProgress,
      streakData,
    ] = await Promise.all([
      // User analytics
      prisma.userAnalytics.findUnique({
        where: { userId },
      }),
      
      // Total attempts count
      prisma.attempt.count({
        where: { userId, isCompleted: true },
      }),
      
      // Recent attempts (last 7 days)
      prisma.attempt.findMany({
        where: {
          userId,
          isCompleted: true,
          completedAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        include: {
          questionAttempts: true,
        },
        orderBy: { completedAt: "desc" },
        take: 10,
      }),
      
      // Get improved weak concepts using new algorithm
      getTopWeakConcepts(userId, 10),
      
      // Certification progress
      prisma.userCertification.findMany({
        where: { userId, isActive: true },
        include: {
          certification: {
            include: {
              topics: {
                include: {
                  _count: {
                    select: { questions: true },
                  },
                },
              },
            },
          },
        },
      }),
      
      // User streak and XP data
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          xp: true,
          level: true,
          currentStreak: true,
          longestStreak: true,
          lastActiveDate: true,
        },
      }),
    ]);

    // Calculate accuracy by topic
    const topicAccuracy = await prisma.$queryRaw`
      SELECT 
        t.id as "topicId",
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
      ORDER BY "accuracy" ASC
    `;

    // Calculate daily activity for the last 30 days
    const dailyActivity = await prisma.$queryRaw`
      SELECT 
        DATE(a."completedAt") as date,
        COUNT(a.id) as "attemptCount",
        AVG(a.score) as "avgScore"
      FROM "attempts" a
      WHERE a."userId" = ${userId} 
        AND a."isCompleted" = true
        AND a."completedAt" >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(a."completedAt")
      ORDER BY date DESC
    `;

    // Calculate performance trends
    const performanceTrend = recentAttempts.map(attempt => ({
      date: attempt.completedAt,
      score: attempt.score,
      accuracy: attempt.questionAttempts.length > 0 
        ? (attempt.correctCount / attempt.questionAttempts.length) * 100 
        : 0,
      type: attempt.type,
    }));

    const dashboardData = {
      overview: {
        totalAttempts,
        overallAccuracy: userAnalytics?.overallAccuracy || 0,
        xp: streakData?.xp || 0,
        level: streakData?.level || 1,
        currentStreak: streakData?.currentStreak || 0,
        longestStreak: streakData?.longestStreak || 0,
      },
      recentActivity: {
        attempts: recentAttempts.map(attempt => ({
          id: attempt.id,
          type: attempt.type,
          score: attempt.score,
          correctCount: attempt.correctCount,
          totalQuestions: attempt.totalQuestions,
          completedAt: attempt.completedAt,
        })),
        dailyActivity,
      },
      performance: {
        topicAccuracy,
        performanceTrend,
        weakConcepts: weakConcepts.map(wc => ({
          conceptId: wc.conceptId,
          conceptName: wc.conceptName,
          topicName: wc.topicName,
          certificationName: wc.certificationName,
          accuracy: wc.accuracy,
          attemptCount: wc.attemptCount,
          confusionScore: wc.confusionScore,
          timeScore: wc.timeScore,
          overallWeakScore: wc.overallWeakScore,
          recommendation: wc.recommendation,
          lastAttemptedAt: wc.lastAttemptedAt,
        })),
      },
      certifications: certificationProgress.map(uc => ({
        id: uc.certification.id,
        name: uc.certification.name,
        startedAt: uc.startedAt,
        targetDate: uc.targetDate,
        topicsCount: uc.certification.topics.length,
        questionsCount: uc.certification.topics.reduce(
          (sum, topic) => sum + topic._count.questions, 
          0
        ),
      })),
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}