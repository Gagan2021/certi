"use server";

import { prisma } from "@/lib/prisma";

/**
 * Compute analytics for a user and save to UserAnalytics table
 */
export async function computeAnalytics(userId: string) {
  try {
    // Get all completed attempts for user
    const attempts = await prisma.attempt.findMany({
      where: {
        userId,
        isCompleted: true,
      },
      include: {
        questionAttempts: {
          include: {
            question: {
              include: {
                topic: true,
                concepts: {
                  include: {
                    concept: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (attempts.length === 0) {
      // Create empty analytics record if doesn't exist
      const existing = await prisma.userAnalytics.findUnique({
        where: { userId },
      });
      if (!existing) {
        await prisma.userAnalytics.create({
          data: {
            userId,
            totalAttempts: 0,
          },
        });
      }
      return {
        totalAttempts: 0,
        overallAccuracy: null,
        topicStats: {},
        conceptStats: {},
        weakConcepts: [],
        avgTime: null,
      };
    }

    // Calculate overall accuracy
    let totalQuestions = 0;
    let totalCorrect = 0;
    let totalTime = 0;
    let timeCount = 0;

    // Topic stats
    const topicStatsMap: Record<string, { correct: number; total: number; time: number; timeCount: number }> = {};

    // Concept stats
    const conceptStatsMap: Record<string, { correct: number; total: number; time: number; timeCount: number }> = {};

    attempts.forEach((attempt) => {
      totalQuestions += attempt.totalQuestions;
      totalCorrect += attempt.correctCount;
      if (attempt.timeTaken) {
        totalTime += attempt.timeTaken;
        timeCount++;
      }

      // Process topic stats
      if (attempt.topicId) {
        if (!topicStatsMap[attempt.topicId]) {
          topicStatsMap[attempt.topicId] = { correct: 0, total: 0, time: 0, timeCount: 0 };
        }
        topicStatsMap[attempt.topicId].correct += attempt.correctCount;
        topicStatsMap[attempt.topicId].total += attempt.totalQuestions;
        if (attempt.timeTaken) {
          topicStatsMap[attempt.topicId].time += attempt.timeTaken;
          topicStatsMap[attempt.topicId].timeCount++;
        }
      }

      // Process concept stats from question attempts
      attempt.questionAttempts.forEach((qa) => {
        if (qa.question.concepts) {
          qa.question.concepts.forEach((qc) => {
            const conceptId = qc.conceptId;
            if (!conceptStatsMap[conceptId]) {
              conceptStatsMap[conceptId] = { correct: 0, total: 0, time: 0, timeCount: 0 };
            }
            conceptStatsMap[conceptId].total++;
            if (qa.isCorrect) {
              conceptStatsMap[conceptId].correct++;
            }
            if (qa.timeSpent) {
              conceptStatsMap[conceptId].time += qa.timeSpent;
              conceptStatsMap[conceptId].timeCount++;
            }
          });
        }
      });
    });

    // Calculate topic stats JSON
    const topicStats: Record<string, any> = {};
    Object.entries(topicStatsMap).forEach(([topicId, stats]) => {
      topicStats[topicId] = {
        accuracy: stats.total > 0 ? stats.correct / stats.total : 0,
        attempts: attempts.filter((a) => a.topicId === topicId).length,
        avgTime: stats.timeCount > 0 ? stats.time / stats.timeCount : null,
      };
    });

    // Calculate concept stats JSON
    const conceptStats: Record<string, any> = {};
    const weakConcepts: string[] = [];

    Object.entries(conceptStatsMap).forEach(([conceptId, stats]) => {
      const accuracy = stats.total > 0 ? stats.correct / stats.total : 0;
      conceptStats[conceptId] = {
        accuracy,
        attempts: stats.total,
        avgTime: stats.timeCount > 0 ? stats.time / stats.timeCount : null,
      };

      // Mark as weak if accuracy < 60% and at least 3 attempts
      if (accuracy < 0.6 && stats.total >= 3) {
        weakConcepts.push(conceptId);
      }
    });

    // overallAccuracy stored as decimal (0.0 to 1.0)
    const overallAccuracy = totalQuestions > 0 ? totalCorrect / totalQuestions : null;
    const avgTime = totalQuestions > 0 && timeCount > 0 ? totalTime / totalQuestions : null;

    // Upsert analytics
    const analyticsExists = await prisma.userAnalytics.findUnique({
      where: { userId },
    });

    if (!analyticsExists) {
      await prisma.userAnalytics.create({
        data: {
          userId,
          totalAttempts: attempts.length,
          overallAccuracy,
          topicStats: topicStats as any,
          conceptStats: conceptStats as any,
          weakConcepts: weakConcepts as any,
          avgTime,
        },
      });
    } else {
      await prisma.userAnalytics.update({
        where: { userId },
        data: {
          totalAttempts: attempts.length,
          overallAccuracy,
          topicStats: topicStats as any,
          conceptStats: conceptStats as any,
          weakConcepts: weakConcepts as any,
          avgTime,
        },
      });
    }

    return {
      totalAttempts: attempts.length,
      overallAccuracy,
      topicStats,
      conceptStats,
      weakConcepts,
      avgTime,
    };
  } catch (error) {
    console.error("Error computing analytics:", error);
    throw error;
  }
}

