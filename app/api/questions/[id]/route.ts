import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const question = await prisma.question.findUnique({
      where: { id },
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

    if (!question) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(question);
  } catch (error) {
    console.error("Error fetching question:", error);
    return NextResponse.json(
      { error: "Failed to fetch question" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Check authentication and admin role
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const adminUser = await prisma.adminUser.findUnique({
      where: { email: session.user.email || "" },
    });

    if (!adminUser || adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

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

    // Update question with transaction
    const updatedQuestion = await prisma.$transaction(async (tx) => {
      // Delete existing options and concepts
      await tx.questionOption.deleteMany({
        where: { questionId: id },
      });

      await tx.questionConcept.deleteMany({
        where: { questionId: id },
      });

      // Update question
      const updatedQ = await tx.question.update({
        where: { id },
        data: {
          question: question,
          topicId,
          difficulty: difficulty ? Number(difficulty) : 3,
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
          options: {
            orderBy: { order: "asc" },
          },
          concepts: {
            include: {
              concept: true,
            },
          },
        },
      });

      return updatedQ;
    });

    return NextResponse.json(updatedQuestion);
  } catch (error) {
    console.error("Error updating question:", error);
    return NextResponse.json(
      { error: "Failed to update question" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    // Check authentication and admin role
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const adminUser = await prisma.adminUser.findUnique({
      where: { email: session.user.email || "" },
    });

    if (!adminUser || adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    // Check if question exists
    const existingQuestion = await prisma.question.findUnique({
      where: { id },
    });

    if (!existingQuestion) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      );
    }

    // Delete question (cascade will handle options and concepts)
    await prisma.question.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Question deleted successfully" });
  } catch (error) {
    console.error("Error deleting question:", error);
    return NextResponse.json(
      { error: "Failed to delete question" },
      { status: 500 }
    );
  }
}