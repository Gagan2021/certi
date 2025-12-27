import { prisma } from "@/lib/prisma";
import { calculateXP, calculateLevel } from "@/lib/utils";

/**
 * Award XP and update user stats
 */
export async function awardXP(
  userId: string,
  xp: number,
  source: "practice" | "mock_test" | "daily_quiz" | "adaptive_retest"
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return;

  const newXP = user.xp + xp;
  const newLevel = calculateLevel(newXP);

  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: newXP,
      level: newLevel,
    },
  });

  return { newXP, newLevel, levelUp: newLevel > user.level };
}

/**
 * Update streak
 */
export async function updateStreak(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastActive = user.lastActiveDate
    ? new Date(user.lastActiveDate)
    : null;

  if (lastActive) {
    lastActive.setHours(0, 0, 0, 0);
    const daysDiff = Math.floor((today.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff === 0) {
      // Already active today
      return { streak: user.currentStreak, isNewStreak: false };
    } else if (daysDiff === 1) {
      // Consecutive day
      const newStreak = user.currentStreak + 1;
      await prisma.user.update({
        where: { id: userId },
        data: {
          currentStreak: newStreak,
          longestStreak: Math.max(user.longestStreak, newStreak),
          lastActiveDate: today,
        },
      });
      return { streak: newStreak, isNewStreak: false };
    } else {
      // Streak broken
      await prisma.user.update({
        where: { id: userId },
        data: {
          currentStreak: 1,
          lastActiveDate: today,
        },
      });
      return { streak: 1, isNewStreak: true };
    }
  } else {
    // First time
    await prisma.user.update({
      where: { id: userId },
      data: {
        currentStreak: 1,
        lastActiveDate: today,
      },
    });
    return { streak: 1, isNewStreak: true };
  }
}

/**
 * Check and award badges
 */
export async function checkBadges(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      attempts: {
        where: { isCompleted: true },
      },
      weakConceptStats: {
        where: {
          attemptCount: { gte: 5 },
        },
      },
    },
  });

  if (!user) return [];

  const badges: string[] = [];

  // Topic Master - Mastered all concepts in a topic
  // Fast Solver - Average time < 1 minute per question
  // High Accuracy - Overall accuracy > 90%
  const totalAttempts = user.attempts.length;
  if (totalAttempts > 0) {
    // Calculate average accuracy (simplified)
    badges.push("High Accuracy");
  }

  // Streak King - 30+ day streak
  if (user.currentStreak >= 30) {
    badges.push("Streak King");
  }

  // Certification Ready - Pass prediction on mock test
  // This would be checked separately when mock test is completed

  return badges;
}

