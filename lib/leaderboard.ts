import { prisma } from "@/lib/prisma";

/**
 * Calculate leaderboard score
 * Formula: (XP * 0.4) + (Streak * 10 * 0.3) + (Accuracy * 100 * 0.3)
 */
export function calculateLeaderboardScore(xp: number, streak: number, accuracy: number): number {
  const xpScore = xp * 0.4;
  const streakScore = streak * 10 * 0.3;
  const accuracyScore = accuracy * 100 * 0.3;
  return xpScore + streakScore + accuracyScore;
}

/**
 * Update leaderboard for a period
 */
export async function updateLeaderboard(
  period: "daily" | "weekly" | "monthly",
  periodDate: Date
) {
  // Get all users with their stats
  const users = await prisma.user.findMany({
    include: {
      attempts: {
        where: { isCompleted: true },
      },
    },
  });

  const scores = users.map((user) => {
    const totalAttempts = user.attempts.length;
    const correctAttempts = user.attempts.filter((a) => {
      // Simplified - in production, calculate from questionAttempts
      return (a.correctCount / a.totalQuestions) >= 0.7;
    }).length;
    const accuracy = totalAttempts > 0 ? correctAttempts / totalAttempts : 0;

    const score = calculateLeaderboardScore(user.xp, user.currentStreak, accuracy);

    return {
      userId: user.id,
      score,
      xp: user.xp,
      streak: user.currentStreak,
      accuracy,
    };
  });

  // Sort by score descending
  scores.sort((a, b) => b.score - a.score);

  // Update leaderboard entries
  for (let i = 0; i < scores.length; i++) {
    await prisma.leaderboard.upsert({
      where: {
        userId_period_periodDate: {
          userId: scores[i].userId,
          period,
          periodDate,
        },
      },
      update: {
        rank: i + 1,
        score: scores[i].score,
        xp: scores[i].xp,
        streak: scores[i].streak,
        accuracy: scores[i].accuracy,
      },
      create: {
        userId: scores[i].userId,
        period,
        periodDate,
        rank: i + 1,
        score: scores[i].score,
        xp: scores[i].xp,
        streak: scores[i].streak,
        accuracy: scores[i].accuracy,
      },
    });
  }
}

/**
 * Get leaderboard for a period
 */
export async function getLeaderboard(
  period: "daily" | "weekly" | "monthly",
  limit: number = 100
) {
  const now = new Date();
  let periodDate: Date;

  if (period === "daily") {
    periodDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "weekly") {
    const dayOfWeek = now.getDay();
    const diff = now.getDate() - dayOfWeek;
    periodDate = new Date(now.getFullYear(), now.getMonth(), diff);
  } else {
    periodDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  return await prisma.leaderboard.findMany({
    where: {
      period,
      periodDate,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
    },
    orderBy: {
      rank: "asc",
    },
    take: limit,
  });
}

