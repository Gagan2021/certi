import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "weekly"; // daily, weekly, monthly
    const limit = parseInt(searchParams.get("limit") || "50");

    // Calculate period start date
    const now = new Date();
    let periodStart: Date;

    switch (period) {
      case "daily":
        periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "weekly":
        const dayOfWeek = now.getDay();
        periodStart = new Date(now.getTime() - dayOfWeek * 24 * 60 * 60 * 1000);
        periodStart.setHours(0, 0, 0, 0);
        break;
      case "monthly":
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      default:
        periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get leaderboard entries for the period
    const leaderboardEntries = await prisma.leaderboard.findMany({
      where: {
        period,
        periodDate: periodStart,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
          },
        },
      },
      orderBy: { rank: "asc" },
      take: limit,
    });

    // If no entries exist for this period, calculate and create them
    if (leaderboardEntries.length === 0) {
      await updateLeaderboardForPeriod(period, periodStart);
      
      // Fetch again after update
      const updatedEntries = await prisma.leaderboard.findMany({
        where: {
          period,
          periodDate: periodStart,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              image: true,
            },
          },
        },
        orderBy: { rank: "asc" },
        take: limit,
      });

      return NextResponse.json({
        period,
        periodStart,
        entries: updatedEntries,
        total: updatedEntries.length,
      });
    }

    return NextResponse.json({
      period,
      periodStart,
      entries: leaderboardEntries,
      total: leaderboardEntries.length,
    });
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    );
  }
}

async function updateLeaderboardForPeriod(period: string, periodStart: Date) {
  try {
    const periodEnd = new Date(periodStart);
    
    switch (period) {
      case "daily":
        periodEnd.setDate(periodEnd.getDate() + 1);
        break;
      case "weekly":
        periodEnd.setDate(periodEnd.getDate() + 7);
        break;
      case "monthly":
        periodEnd.setMonth(periodEnd.getMonth() + 1);
        break;
    }

    // Calculate user scores for the period
    const userScores = await prisma.$queryRaw`
      SELECT 
        u.id as "userId",
        u.xp,
        u."currentStreak",
        COALESCE(AVG(CASE WHEN a."isCompleted" THEN a.score ELSE NULL END), 0) as "avgAccuracy",
        COUNT(CASE WHEN a."isCompleted" THEN 1 ELSE NULL END) as "completedAttempts"
      FROM users u
      LEFT JOIN attempts a ON a."userId" = u.id 
        AND a."completedAt" >= ${periodStart}
        AND a."completedAt" < ${periodEnd}
        AND a."isCompleted" = true
      GROUP BY u.id, u.xp, u."currentStreak"
      HAVING COUNT(CASE WHEN a."isCompleted" THEN 1 ELSE NULL END) > 0
      ORDER BY u.xp DESC, u."currentStreak" DESC, "avgAccuracy" DESC
    ` as any[];

    // Calculate leaderboard scores and ranks
    const leaderboardData = userScores.map((user, index) => {
      // Leaderboard score formula: (XP × 0.4) + (Streak × 10 × 0.3) + (Accuracy × 100 × 0.3)
      const score = 
        (user.xp * 0.4) + 
        (user.currentStreak * 10 * 0.3) + 
        (user.avgAccuracy * 0.3);

      return {
        userId: user.userId,
        period,
        periodDate: periodStart,
        rank: index + 1,
        score: Math.round(score * 100) / 100,
        xp: user.xp,
        streak: user.currentStreak,
        accuracy: Math.round(user.avgAccuracy * 100) / 100,
      };
    });

    // Delete existing entries for this period
    await prisma.leaderboard.deleteMany({
      where: {
        period,
        periodDate: periodStart,
      },
    });

    // Insert new leaderboard entries
    if (leaderboardData.length > 0) {
      await prisma.leaderboard.createMany({
        data: leaderboardData,
      });
    }
  } catch (error) {
    console.error("Error updating leaderboard:", error);
    throw error;
  }
}