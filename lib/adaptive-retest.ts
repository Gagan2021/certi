import { prisma } from "@/lib/prisma";

interface WeakConcept {
  conceptId: string;
  accuracy: number;
  attemptCount: number;
  confusionCount: number;
}

interface RetestQuestion {
  questionId: string;
  reason: "weak_concept" | "related_topic" | "new_question";
}

/**
 * Analyzes user's attempt to identify weak concepts
 */
export async function analyzeWeakConcepts(userId: string, attemptId: string) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      questionAttempts: {
        include: {
          question: {
            include: {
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

  if (!attempt) return [];

  const conceptStats: Record<string, { correct: number; total: number; confusion: number }> = {};

  // Analyze each question attempt
  for (const qa of attempt.questionAttempts) {
    const concepts = qa.question.concepts.map((qc) => qc.concept);
    
    for (const concept of concepts) {
      if (!conceptStats[concept.id]) {
        conceptStats[concept.id] = { correct: 0, total: 0, confusion: 0 };
      }
      
      conceptStats[concept.id].total++;
      if (qa.isCorrect) {
        conceptStats[concept.id].correct++;
      } else {
        // Check for confusion (same wrong option repeated)
        // This is simplified - in production, track option IDs
        conceptStats[concept.id].confusion++;
      }
    }
  }

  // Calculate weak concepts
  const weakConcepts: WeakConcept[] = [];
  for (const [conceptId, stats] of Object.entries(conceptStats)) {
    const accuracy = stats.total > 0 ? stats.correct / stats.total : 0;
    if (accuracy < 0.6 || stats.confusion > 2) {
      weakConcepts.push({
        conceptId,
        accuracy,
        attemptCount: stats.total,
        confusionCount: stats.confusion,
      });
    }
  }

  // Update WeakConceptStats
  for (const weak of weakConcepts) {
    await prisma.weakConceptStats.upsert({
      where: {
        userId_conceptId: {
          userId,
          conceptId: weak.conceptId,
        },
      },
      update: {
        attemptCount: { increment: weak.attemptCount },
        correctCount: { increment: Math.round(weak.accuracy * weak.attemptCount) },
        confusionCount: { increment: weak.confusionCount },
        lastAttemptedAt: new Date(),
      },
      create: {
        userId,
        conceptId: weak.conceptId,
        attemptCount: weak.attemptCount,
        correctCount: Math.round(weak.accuracy * weak.attemptCount),
        confusionCount: weak.confusionCount,
        lastAttemptedAt: new Date(),
      },
    });
  }

  return weakConcepts;
}

/**
 * Generates adaptive retest questions
 * 60% weak concepts, 25% related topics, 15% new questions
 */
export async function generateAdaptiveRetest(
  userId: string,
  certificationId: string,
  questionCount: number = 20
) {
  // Get weak concepts for user
  const weakStats = await prisma.weakConceptStats.findMany({
    where: {
      userId,
      concept: {
        topic: {
          certificationId,
        },
      },
    },
    include: {
      concept: {
        include: {
          topic: true,
        },
      },
    },
    orderBy: [
      { confusionCount: "desc" },
      { attemptCount: "desc" },
    ],
    take: 10,
  });

  const weakConceptIds = weakStats.map((ws) => ws.conceptId);
  const weakTopicIds = [...new Set(weakStats.map((ws) => ws.concept.topicId))];

  // 60% weak concepts
  const weakCount = Math.floor(questionCount * 0.6);
  const weakQuestions = await prisma.question.findMany({
    where: {
      topic: {
        certificationId,
      },
      concepts: {
        some: {
          conceptId: { in: weakConceptIds },
        },
      },
    },
    include: {
      options: true,
      concepts: {
        include: {
          concept: true,
        },
      },
    },
    take: weakCount,
  });

  // 25% related topics
  const relatedCount = Math.floor(questionCount * 0.25);
  const relatedQuestions = await prisma.question.findMany({
    where: {
      topicId: { in: weakTopicIds },
      id: { notIn: weakQuestions.map((q) => q.id) },
    },
    include: {
      options: true,
      concepts: {
        include: {
          concept: true,
        },
      },
    },
    take: relatedCount,
  });

  // 15% new questions (not from weak topics)
  const newCount = questionCount - weakQuestions.length - relatedQuestions.length;
  const newQuestions = await prisma.question.findMany({
    where: {
      topic: {
        certificationId,
        id: { notIn: weakTopicIds },
      },
      id: { notIn: [...weakQuestions.map((q) => q.id), ...relatedQuestions.map((q) => q.id)] },
    },
    include: {
      options: true,
      concepts: {
        include: {
          concept: true,
        },
      },
    },
    take: newCount,
  });

  // Shuffle and combine
  const allQuestions = [
    ...weakQuestions.map((q) => ({ ...q, reason: "weak_concept" as const })),
    ...relatedQuestions.map((q) => ({ ...q, reason: "related_topic" as const })),
    ...newQuestions.map((q) => ({ ...q, reason: "new_question" as const })),
  ];

  // Simple shuffle
  for (let i = allQuestions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allQuestions[i], allQuestions[j]] = [allQuestions[j], allQuestions[i]];
  }

  return allQuestions.slice(0, questionCount);
}

