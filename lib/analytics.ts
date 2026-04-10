import { prisma } from "@/lib/prisma";

export async function getAnalytics(userId: string) {
  try {
    // Get all attempts for user
    const attempts = await prisma.attempt.findMany({
      where: {
        userId,
        isCompleted: true,
      },
      include: {
        questionAttempts: true,
      },
      orderBy: {
        startedAt: "desc",
      },
      take: 10,
    });

    // Calculate average accuracy
    let totalCorrect = 0;
    let totalQuestions = 0;
    let totalTime = 0;
    let timeCount = 0;

    attempts.forEach((attempt) => {
      totalCorrect += attempt.correctCount;
      totalQuestions += attempt.totalQuestions;
      if (attempt.timeTaken) {
        totalTime += attempt.timeTaken;
        timeCount++;
      }
    });

    const avgAccuracy =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null;
    const avgTimePerQuestion =
      totalQuestions > 0 && timeCount > 0 ? totalTime / totalQuestions : null;

    // Get weak concepts
    const weakConceptStats = await prisma.weakConceptStats.findMany({
      where: {
        userId,
        attemptCount: { gte: 3 }, // At least 3 attempts
      },
      include: {
        concept: {
          select: {
            name: true,
          },
        },
      },
      orderBy: [
        { confusionCount: "desc" },
        { attemptCount: "desc" },
      ],
      take: 10,
    });

    const weakConcepts = weakConceptStats
      .filter((wcs) => {
        const accuracy = wcs.attemptCount > 0 ? wcs.correctCount / wcs.attemptCount : 0;
        return accuracy < 0.6; // Less than 60% accuracy
      })
      .map((wcs) => ({
        conceptId: wcs.conceptId,
        conceptName: wcs.concept.name,
        accuracy: wcs.attemptCount > 0 ? wcs.correctCount / wcs.attemptCount : 0,
        attemptCount: wcs.attemptCount,
      }));

    return {
      avgAccuracy,
      avgTimePerQuestion,
      totalAttempts: attempts.length,
      weakConceptsCount: weakConcepts.length,
      weakConcepts,
      recentAttempts: attempts.map((a) => ({
        id: a.id,
        type: a.type,
        score: a.score,
        correctCount: a.correctCount,
        questionCount: a.totalQuestions,
        startedAt: a.startedAt,
      })),
    };
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return {
      avgAccuracy: null,
      avgTimePerQuestion: null,
      totalAttempts: 0,
      weakConceptsCount: 0,
      weakConcepts: [],
      recentAttempts: [],
    };
  }
}

