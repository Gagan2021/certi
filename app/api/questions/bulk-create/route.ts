import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

    const body = await request.json();
    const { questions } = body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json(
        { error: "Questions array is required" },
        { status: 400 }
      );
    }

    // ✅ Get certification ID from first question's topic
    const firstTopicId = questions[0]?.topicId;
    const topic = await prisma.topic.findUnique({
      where: { id: firstTopicId },
      select: { certificationId: true }
    });

    // Create all questions in a transaction
    const createdQuestions = await prisma.$transaction(
      questions.map((questionData: any) => {
        return prisma.question.create({
          data: {
            question: questionData.question,
            topicId: questionData.topicId,
            certificationId: topic?.certificationId, // ✅ Add certification ID
            difficulty: questionData.difficulty, // Already a number from form
            explanation: questionData.explanation,
            type: "multiple_choice",
            options: {
              create: questionData.options.map((opt: any) => ({
                text: opt.text,
                isCorrect: opt.isCorrect,
                order: opt.order,
              })),
            },
            concepts: {
              create: questionData.conceptIds.map((conceptId: string) => ({
                conceptId,
              })),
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
        });
      })
    );

    return NextResponse.json({
      success: true,
      count: createdQuestions.length,
      questions: createdQuestions,
    });
  } catch (error: any) {
    console.error("Error creating bulk questions:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create questions" },
      { status: 500 }
    );
  }
}
