import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const mockTest = await prisma.mockTest.findUnique({
      where: { id },
      include: {
        certification: {
          select: { id: true, name: true },
        },
      },
    });

    if (!mockTest) {
      return NextResponse.json(
        { error: "Mock test not found" },
        { status: 404 }
      );
    }

    // Fetch questions
    const questions = await prisma.question.findMany({
      where: {
        id: {
          in: mockTest.questionIds,
        },
      },
      include: {
        options: {
          select: {
            id: true,
            text: true,
            order: true,
            // DO NOT include isCorrect here to prevent cheating via network inspection
          },
        },
      },
    });

    // Fisher-Yates Shuffle Helper
    function shuffleArray<T>(array: T[]): T[] {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    // Shuffle questions
    const shuffledQuestions = shuffleArray([...questions]).map(q => ({
      ...q,
      // Shuffle options for each question
      options: shuffleArray([...q.options])
    }));

    return NextResponse.json({
      ...mockTest,
      questions: shuffledQuestions,
    });
  } catch (error) {
    console.error("Error fetching mock test:", error);
    return NextResponse.json(
      { error: "Failed to fetch mock test" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const mockTest = await prisma.mockTest.findUnique({
      where: { id },
    });

    if (!mockTest) {
      return NextResponse.json(
        { error: "Mock test not found" },
        { status: 404 }
      );
    }

    await prisma.mockTest.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting mock test:", error);
    return NextResponse.json(
      { error: "Failed to delete mock test" },
      { status: 500 }
    );
  }
}
