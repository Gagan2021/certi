import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureUserExists } from "@/lib/ensure-user";
import { analyzeWeakConcepts } from "@/lib/adaptive-retest";
import { awardXP, updateStreak } from "@/lib/gamification";
import { calculateXP } from "@/lib/utils";
import { updateAnalytics } from "@/lib/update-analytics";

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
    const type = searchParams.get("type"); // practice, mock_test, daily_quiz, etc.
    const certificationId = searchParams.get("certificationId");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    const userId = session.user.id;

    const where: any = { userId, isCompleted: true };

    if (type) {
      where.type = type;
    }

    if (certificationId) {
      where.certificationId = certificationId;
    }

    const [attempts, total] = await Promise.all([
      prisma.attempt.findMany({
        where,
        include: {
          questionAttempts: {
            include: {
              question: {
                include: {
                  topic: {
                    include: {
                      certification: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { completedAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.attempt.count({ where }),
    ]);

    return NextResponse.json({
      attempts,
      total,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error("Error fetching attempts:", error);
    return NextResponse.json(
      { error: "Failed to fetch attempts" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Ensure user exists in database
    await ensureUserExists(session.user);

    const body = await request.json();
    const {
      certificationId,
      topicId,
      mockTestId, // For specific mock tests
      type,
      mode,
      questionCount,
      questionAttempts,
      totalTime,
    } = body;

    const userId = session.user.id;

    if (!questionAttempts || !Array.isArray(questionAttempts)) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const totalQuestions = questionCount || questionAttempts.length;
    const correctCount = questionAttempts.filter(
      (qa: { isCorrect: boolean }) => qa.isCorrect
    ).length;

    // Calculate score as percentage (0 to 100)
    const score = totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;

    // Determine passing score (default 90%, or from MockTest if provided)
    let passingScore = 90; // Default
    if (mockTestId) {
      const mockTest = await prisma.mockTest.findUnique({ where: { id: mockTestId } });
      if (mockTest?.passingScore) {
        passingScore = mockTest.passingScore;
      }
    }

    // Backend validated pass/fail
    const isPassed = score >= passingScore;

    // Create attempt
    const attempt = await prisma.attempt.create({
      data: {
        userId,
        certificationId: certificationId || null,
        topicId: topicId || null,
        mockTestId: mockTestId || null,
        type: type || "practice",
        mode: mode || null,
        totalQuestions,
        correctCount,
        score,
        timeTaken: totalTime || null,
        isCompleted: true,
        isPassed, // Store backend-validated result
        completedAt: new Date(),
      },
    });

    // Create question attempts
    if (questionAttempts.length > 0) {
      await prisma.questionAttempt.createMany({
        data: questionAttempts.map((qa: any) => ({
          attemptId: attempt.id,
          questionId: qa.questionId,
          selectedOptionId: qa.selectedOptionId || null,
          userAnswer: qa.userAnswer || null,
          isCorrect: qa.isCorrect || false,
          timeSpent: qa.timeSpent || null,
        })),
      });
    }

    // Update weak concept stats
    for (const qa of questionAttempts) {
      if (qa.conceptIds && Array.isArray(qa.conceptIds)) {
        for (const conceptId of qa.conceptIds) {
          await prisma.weakConceptStats.upsert({
            where: {
              userId_conceptId: {
                userId,
                conceptId,
              },
            },
            update: {
              attemptCount: { increment: 1 },
              correctCount: qa.isCorrect ? { increment: 1 } : undefined,
              lastAttemptedAt: new Date(),
              confusionCount: qa.isCorrect ? undefined : { increment: 1 },
            },
            create: {
              userId,
              conceptId,
              attemptCount: 1,
              correctCount: qa.isCorrect ? 1 : 0,
              lastAttemptedAt: new Date(),
              confusionCount: qa.isCorrect ? 0 : 1,
            },
          });
        }
      }
    }

    // Analyze weak concepts for adaptive retest
    if (type === "practice" || type === "mock_test") {
      await analyzeWeakConcepts(userId, attempt.id);
    }

    // Award XP and update streak
    const avgDifficulty = "medium"; // In production, calculate from questions
    const xp = calculateXP(correctCount, avgDifficulty);
    await awardXP(userId, xp, type as any);
    await updateStreak(userId);

    // Update analytics
    await updateAnalytics(userId);

    return NextResponse.json(attempt, { status: 201 });
  } catch (error) {
    console.error("Error creating attempt:", error);
    return NextResponse.json(
      { error: "Failed to create attempt" },
      { status: 500 }
    );
  }
}

