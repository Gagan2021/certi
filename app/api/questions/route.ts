import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  try {
    // ✅ FIX #1: Add admin authentication
    await requireAdmin();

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

    // ✅ FIX #3: Get certification ID from topic
    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      select: { certificationId: true }
    });

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      );
    }

    // Check for duplicate question
    const existingQuestion = await prisma.question.findFirst({
      where: {
        question: {
          equals: question.trim(),
          mode: 'insensitive',
        },
        topicId,
      }
    });

    if (existingQuestion) {
      return NextResponse.json(
        { error: "A similar question already exists for this topic" },
        { status: 409 }
      );
    }

    // Create question with options
    const createdQuestion = await prisma.question.create({
      data: {
        question,
        topicId,
        certificationId: topic.certificationId, // ✅ FIX #3: Add certification ID
        difficulty: difficulty ? Number(difficulty) : 3, // ✅ FIX #2: Convert to number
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
    // ✅ FIX #4: Add admin authentication for GET
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get("topicId");
    const difficulty = searchParams.get("difficulty");
    const limit = parseInt(searchParams.get("limit") || "10");

    const questions = await prisma.question.findMany({
      where: {
        ...(topicId && { topicId }),
        ...(difficulty && { difficulty: Number(difficulty) }),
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

