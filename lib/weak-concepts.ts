import { prisma } from "@/lib/prisma";

export interface WeakConceptScore {
  conceptId: string;
  conceptName: string;
  topicName: string;
  certificationName: string;
  accuracy: number;
  attemptCount: number;
  confusionScore: number;
  timeScore: number;
  overallWeakScore: number; // 0-100, higher = weaker
  lastAttemptedAt: Date | null;
  recommendation: string;
}

/**
 * Calculate weak concept scores using an advanced algorithm
 * 
 * Formula:
 * Weak Score = (1 - accuracy) * 0.4 + (confusion_score) * 0.3 + (time_score) * 0.3
 * 
 * Where:
 * - accuracy = correct_count / attempt_count (0-1)
 * - confusion_score = (repeated_wrong_options / total_attempts) (0-1)
 * - time_score = (avg_time_spent / avg_time_for_topic) (0-1)
 */
export async function calculateWeakConcepts(
  userId: string,
  minAttempts: number = 3
): Promise<WeakConceptScore[]> {
  try {
    // Get all weak concept stats for the user
    const weakConceptStats = await prisma.weakConceptStats.findMany({
      where: {
        userId,
        attemptCount: { gte: minAttempts },
      },
      include: {
        concept: {
          include: {
            topic: {
              include: {
                certification: true,
              },
            },
          },
        },
      },
    });

    if (weakConceptStats.length === 0) {
      return [];
    }

    // Get average time spent per topic for normalization
    const topicAverageTimes = await prisma.$queryRaw<
      Array<{ topicId: string; avgTime: number }>
    >`
      SELECT 
        q."topicId",
        AVG(qa."timeTaken") as "avgTime"
      FROM "question_attempts" qa
      JOIN "questions" q ON qa."questionId" = q.id
      JOIN "attempts" a ON a.id = qa."attemptId"
      WHERE a."userId" = ${userId} AND qa."timeTaken" IS NOT NULL
      GROUP BY q."topicId"
    `;

    const topicTimeMap = new Map(
      topicAverageTimes.map((t) => [t.topicId, t.avgTime || 0])
    );

    // Calculate weak scores
    const weakScores: WeakConceptScore[] = weakConceptStats.map((wc) => {
      // 1. Accuracy Score (0-1, lower is worse)
      const accuracy =
        wc.attemptCount > 0 ? wc.correctCount / wc.attemptCount : 0;

      // 2. Confusion Score (0-1, higher is worse)
      // Repeated wrong options indicate confusion
      const confusionScore =
        wc.attemptCount > 0 ? wc.confusionCount / wc.attemptCount : 0;

      // 3. Time Score (0-1, higher is worse)
      // If spending too much time, indicates struggle
      const topicAvgTime = topicTimeMap.get(wc.concept.topicId) || 60;
      const timeScore =
        wc.avgTimeSpent && topicAvgTime > 0
          ? Math.min(wc.avgTimeSpent / topicAvgTime, 1)
          : 0;

      // 4. Recency Factor (recent attempts weighted higher)
      const daysSinceLastAttempt = wc.lastAttemptedAt
        ? Math.floor(
            (Date.now() - new Date(wc.lastAttemptedAt).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 999;
      const recencyFactor = Math.max(0, 1 - daysSinceLastAttempt / 30); // Decay over 30 days

      // 5. Overall Weak Score (0-100, higher = weaker)
      // Weighted formula
      const weakScore =
        ((1 - accuracy) * 0.4 + confusionScore * 0.3 + timeScore * 0.3) *
        100 *
        (0.7 + recencyFactor * 0.3); // Apply recency factor

      // Generate recommendation
      let recommendation = "";
      if (accuracy < 0.5) {
        recommendation = "Critical: Focus on understanding core concepts";
      } else if (accuracy < 0.7) {
        recommendation = "High priority: Practice more questions on this topic";
      } else if (confusionScore > 0.3) {
        recommendation = "Review common mistakes and misconceptions";
      } else if (timeScore > 0.7) {
        recommendation = "Practice to improve speed and efficiency";
      } else {
        recommendation = "Continue practicing to master this concept";
      }

      return {
        conceptId: wc.conceptId,
        conceptName: wc.concept.name,
        topicName: wc.concept.topic.name,
        certificationName: wc.concept.topic.certification.name,
        accuracy: Math.round(accuracy * 100),
        attemptCount: wc.attemptCount,
        confusionScore: Math.round(confusionScore * 100),
        timeScore: Math.round(timeScore * 100),
        overallWeakScore: Math.round(weakScore),
        lastAttemptedAt: wc.lastAttemptedAt,
        recommendation,
      };
    });

    // Sort by weak score (highest first = weakest concepts)
    return weakScores.sort((a, b) => b.overallWeakScore - a.overallWeakScore);
  } catch (error) {
    console.error("Error calculating weak concepts:", error);
    return [];
  }
}

/**
 * Get top weak concepts for a user
 */
export async function getTopWeakConcepts(
  userId: string,
  limit: number = 10
): Promise<WeakConceptScore[]> {
  const allWeakConcepts = await calculateWeakConcepts(userId);
  return allWeakConcepts.slice(0, limit);
}

/**
 * Get weak concepts by certification
 */
export async function getWeakConceptsByCertification(
  userId: string,
  certificationId: string
): Promise<WeakConceptScore[]> {
  const allWeakConcepts = await calculateWeakConcepts(userId);
  return allWeakConcepts.filter(
    (wc) => wc.certificationName === certificationId
  );
}

/**
 * Update weak concept stats after an attempt
 */
export async function updateWeakConceptStats(
  userId: string,
  questionId: string,
  isCorrect: boolean,
  selectedOptionId: string | null,
  correctOptionId: string | null,
  timeTaken: number | null
): Promise<void> {
  try {
    // Get question details
    const question = await prisma.question.findUnique({
      where: { id: questionId },
      include: {
        concepts: {
          include: {
            concept: true,
          },
        },
        options: true,
      },
    });

    if (!question) return;

    // Update stats for each concept associated with this question
    for (const qc of question.concepts) {
      const conceptId = qc.conceptId;

      // Get or create weak concept stats
      let stats = await prisma.weakConceptStats.findUnique({
        where: {
          userId_conceptId: {
            userId,
            conceptId,
          },
        },
      });

      if (!stats) {
        stats = await prisma.weakConceptStats.create({
          data: {
            userId,
            conceptId,
            attemptCount: 0,
            correctCount: 0,
            confusionCount: 0,
          },
        });
      }

      // Calculate confusion count
      let newConfusionCount = stats.confusionCount;
      if (!isCorrect && selectedOptionId && correctOptionId) {
        // Check if this is the same wrong option as before
        const previousAttempts = await prisma.questionAttempt.findMany({
          where: {
            question: {
              concepts: {
                some: {
                  conceptId,
                },
              },
            },
            attemptId: {
              in: (
                await prisma.attempt.findMany({
                  where: { userId },
                  select: { id: true },
                })
              ).map((a) => a.id),
            },
            isCorrect: false,
            selectedOptionId,
          },
          take: 1,
        });

        if (previousAttempts.length > 0) {
          newConfusionCount++;
        }
      }

      // Calculate average time spent
      const newAvgTime =
        stats.avgTimeSpent && timeTaken
          ? (stats.avgTimeSpent * stats.attemptCount + timeTaken) /
            (stats.attemptCount + 1)
          : timeTaken || 0;

      // Update stats
      await prisma.weakConceptStats.update({
        where: {
          userId_conceptId: {
            userId,
            conceptId,
          },
        },
        data: {
          attemptCount: stats.attemptCount + 1,
          correctCount: stats.correctCount + (isCorrect ? 1 : 0),
          confusionCount: newConfusionCount,
          avgTimeSpent: newAvgTime,
          lastAttemptedAt: new Date(),
        },
      });
    }
  } catch (error) {
    console.error("Error updating weak concept stats:", error);
  }
}
