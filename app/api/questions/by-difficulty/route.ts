import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get("topicId");
    const difficulty = searchParams.get("difficulty");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!topicId) {
      return NextResponse.json(
        { error: "Topic ID is required" },
        { status: 400 }
      );
    }

    let difficultyFilter: any = {};

    if (difficulty && difficulty !== "mixed") {
      switch (difficulty) {
        case "easy":
          difficultyFilter = { difficulty: { in: [1, 2] } };
          break;
        case "medium":
          difficultyFilter = { difficulty: { in: [2, 3, 4] } };
          break;
        case "hard":
          difficultyFilter = { difficulty: { in: [4, 5] } };
          break;
      }
    }

    const questions = await prisma.question.findMany({
      where: {
        topicId,
        ...difficultyFilter,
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
      orderBy: {
        createdAt: "desc",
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

    // Shuffle questions and their options
    const shuffledQuestions = shuffleArray([...questions]).map(q => ({
      ...q,
      options: shuffleArray([...q.options])
    }));

    return NextResponse.json(shuffledQuestions);
  } catch (error) {
    console.error("Error fetching questions by difficulty:", error);
    return NextResponse.json(
      { error: "Failed to fetch questions" },
      { status: 500 }
    );
  }
}