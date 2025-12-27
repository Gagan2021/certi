import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      question,
      topicId,
      difficulty,
      explanation,
      options,
      conceptIds,
    } = body;

    // Validate required fields
    if (!question || !topicId || !options || options.length < 2) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate at least one correct option
    const hasCorrect = options.some((opt: { isCorrect: boolean }) => opt.isCorrect);
    if (!hasCorrect) {
      return NextResponse.json(
        { error: "At least one option must be correct" },
        { status: 400 }
      );
    }

    // Create question with options
    const createdQuestion = await prisma.question.create({
      data: {
        question,
        topicId,
        difficulty: difficulty || "medium",
        explanation,
        options: {
          create: options.map((opt: { text: string; isCorrect: boolean }, index: number) => ({
            text: opt.text,
            isCorrect: opt.isCorrect,
            order: index,
          })),
        },
        concepts: conceptIds && conceptIds.length > 0 ? {
          create: conceptIds.map((conceptId: string) => ({
            conceptId,
          })),
        } : undefined,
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

    return NextResponse.json(createdQuestion, { status: 201 });
  } catch (error) {
    console.error("Error creating question:", error);
    return NextResponse.json(
      { error: "Failed to create question" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get("topicId");
    const difficulty = searchParams.get("difficulty");
    const limit = parseInt(searchParams.get("limit") || "10");

    const questions = await prisma.question.findMany({
      where: {
        ...(topicId && { topicId }),
        ...(difficulty && { difficulty }),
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
      },
      take: limit,
    });

    return NextResponse.json(questions);
  } catch (error) {
    console.error("Error fetching questions:", error);
    return NextResponse.json(
      { error: "Failed to fetch questions" },
      { status: 500 }
    );
  }
}

