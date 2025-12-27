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
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if user already has a daily challenge for today
    let dailyChallenge = await prisma.dailyChallenge.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    // If no challenge exists for today, create one
    if (!dailyChallenge) {
      // Get user's enrolled certifications
      const userCertifications = await prisma.userCertification.findMany({
        where: { userId, isActive: true },
        include: {
          certification: {
            include: {
              topics: true,
            },
          },
        },
      });

      if (userCertifications.length === 0) {
        return NextResponse.json(
          { error: "No active certifications found. Please enroll in a certification first." },
          { status: 400 }
        );
      }

      // Get random questions from user's certifications
      const certificationIds = userCertifications.map(uc => uc.certificationId);
      
      // Get 5 random questions with mixed difficulty
      const questions = await prisma.question.findMany({
        where: {
          certificationId: { in: certificationIds },
        },
        include: {
          options: {
            orderBy: { order: "asc" },
          },
          concepts: {
            include: {
              concept: true,
            },
          },
          topic: {
            include: {
              certification: true,
            },
          },
        },
        take: 100, // Get more to randomize
      });

      if (questions.length < 5) {
        return NextResponse.json(
          { error: "Not enough questions available for daily quiz" },
          { status: 400 }
        );
      }

      // Select 5 random questions with mixed difficulty
      const shuffled = questions.sort(() => Math.random() - 0.5);
      const selectedQuestions = shuffled.slice(0, 5);
      const questionIds = selectedQuestions.map(q => q.id);

      // Create daily challenge
      dailyChallenge = await prisma.dailyChallenge.create({
        data: {
          userId,
          date: today,
          questionIds,
          completed: false,
          score: null,
          xpEarned: 0,
        },
      });

      return NextResponse.json({
        challenge: dailyChallenge,
        questions: selectedQuestions,
      });
    }

    // If challenge exists, get the questions
    const questions = await prisma.question.findMany({
      where: {
        id: { in: dailyChallenge.questionIds },
      },
      include: {
        options: {
          orderBy: { order: "asc" },
        },
        concepts: {
          include: {
            concept: true,
          },
        },
        topic: {
          include: {
            certification: true,
          },
        },
      },
    });

    // Sort questions in the same order as questionIds
    const sortedQuestions = dailyChallenge.questionIds.map(id =>
      questions.find(q => q.id === id)
    ).filter(Boolean);

    return NextResponse.json({
      challenge: dailyChallenge,
      questions: sortedQuestions,
    });
  } catch (error) {
    console.error("Error fetching daily quiz:", error);
    return NextResponse.json(
      { error: "Failed to fetch daily quiz" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();
    const { questionAttempts } = body;

    if (!questionAttempts || !Array.isArray(questionAttempts)) {
      return NextResponse.json(
        { error: "Question attempts are required" },
        { status: 400 }
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get today's challenge
    const dailyChallenge = await prisma.dailyChallenge.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    if (!dailyChallenge) {
      return NextResponse.json(
        { error: "No daily challenge found for today" },
        { status: 404 }
      );
    }

    if (dailyChallenge.completed) {
      return NextResponse.json(
        { error: "Daily challenge already completed" },
        { status: 400 }
      );
    }

    // Calculate score
    const correctCount = questionAttempts.filter(
      (qa: { isCorrect: boolean }) => qa.isCorrect
    ).length;
    const totalQuestions = questionAttempts.length;
    const score = Math.round((correctCount / totalQuestions) * 100);

    // Calculate XP reward (base 10 XP + 5 XP per correct answer)
    const baseXP = 10;
    const bonusXP = correctCount * 5;
    const perfectBonus = correctCount === totalQuestions ? 20 : 0;
    const xpEarned = baseXP + bonusXP + perfectBonus;

    // Update daily challenge
    const updatedChallenge = await prisma.dailyChallenge.update({
      where: { id: dailyChallenge.id },
      data: {
        completed: true,
        score,
        xpEarned,
      },
    });

    // Award XP to user
    await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: xpEarned },
      },
    });

    // Create attempt record for tracking
    await prisma.attempt.create({
      data: {
        userId,
        type: "daily_quiz",
        totalQuestions,
        correctCount,
        score,
        isCompleted: true,
        completedAt: new Date(),
        questionAttempts: {
          create: questionAttempts.map((qa: any) => ({
            questionId: qa.questionId,
            selectedOptionId: qa.selectedOptionId || null,
            isCorrect: qa.isCorrect || false,
            timeSpent: qa.timeSpent || null,
          })),
        },
      },
    });

    return NextResponse.json({
      challenge: updatedChallenge,
      results: {
        score,
        correctCount,
        totalQuestions,
        xpEarned,
        accuracy: score,
      },
    });
  } catch (error) {
    console.error("Error submitting daily quiz:", error);
    return NextResponse.json(
      { error: "Failed to submit daily quiz" },
      { status: 500 }
    );
  }
}