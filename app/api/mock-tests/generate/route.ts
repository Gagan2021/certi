import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import OpenAI from "openai";

const generateMockTestSchema = z.object({
  certificationId: z.string().min(1),
  totalQuestions: z.number().min(5).max(100).default(50),
  difficulty: z.enum(["advanced", "expert", "mixed"]).default("advanced"),
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = generateMockTestSchema.parse(body);

    // Get certification details
    const certification = await prisma.certification.findUnique({
      where: { id: validatedData.certificationId },
      include: {
        topics: {
          include: {
            concepts: true,
          },
        },
      },
    });

    if (!certification) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    // Get user for tracking
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    // Generate mock test name using AI
    const nameResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: `Generate a professional mock test name for ${certification.name} certification. 
          The name should be concise, descriptive, and indicate it's a mock test.
          Return only the name, nothing else.`,
        },
      ],
      max_tokens: 50,
    });

    const mockTestName =
      nameResponse.choices[0]?.message?.content?.trim() ||
      `${certification.name} Mock Test ${new Date().toLocaleDateString()}`;

    // Get questions with higher difficulty
    const minDifficulty =
      validatedData.difficulty === "expert" ? 4 : validatedData.difficulty === "advanced" ? 3 : 2;

    const questions = await prisma.question.findMany({
      where: {
        certificationId: validatedData.certificationId,
        difficulty: {
          gte: minDifficulty,
        },
      },
      select: { id: true, difficulty: true },
      take: validatedData.totalQuestions * 2, // Get more to select from
    });

    if (questions.length < validatedData.totalQuestions) {
      return NextResponse.json(
        {
          error: `Not enough questions available. Found ${questions.length}, need ${validatedData.totalQuestions}`,
        },
        { status: 400 }
      );
    }

    // Select questions with balanced difficulty
    const selectedQuestions = selectBalancedQuestions(
      questions,
      validatedData.totalQuestions,
      validatedData.difficulty
    );

    // Generate description using AI based on selected questions
    const descriptionResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: `Create a brief, professional description for a mock test for ${certification.name} certification.
          The test has ${selectedQuestions.length} questions with ${validatedData.difficulty} difficulty level.
          The description should be 1-2 sentences and highlight the test's purpose and difficulty.
          Return only the description, nothing else.`,
        },
      ],
      max_tokens: 100,
    });

    const mockTestDescription =
      descriptionResponse.choices[0]?.message?.content?.trim() ||
      `${validatedData.difficulty.charAt(0).toUpperCase() + validatedData.difficulty.slice(1)} level mock test for ${certification.name} with ${selectedQuestions.length} questions`;

    // Create mock test
    const mockTest = await prisma.mockTest.create({
      data: {
        certificationId: validatedData.certificationId,
        name: mockTestName,
        description: mockTestDescription,
        totalQuestions: selectedQuestions.length,
        timeLimit: Math.ceil((selectedQuestions.length / 60) * 90), // ~90 seconds per question
        passingScore: 70,
        difficulty: validatedData.difficulty,
        questionIds: selectedQuestions.map((q) => q.id),
        generatedBy: user?.id,
        isPublished: true,
      },
    });

    return NextResponse.json(mockTest, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    console.error("Error generating mock test:", error);
    return NextResponse.json(
      { error: "Failed to generate mock test" },
      { status: 500 }
    );
  }
}

function selectBalancedQuestions(
  questions: Array<{ id: string; difficulty: number }>,
  count: number,
  difficulty: string
): Array<{ id: string; difficulty: number }> {
  // Shuffle questions
  const shuffled = [...questions].sort(() => Math.random() - 0.5);

  // For expert: 60% hard (4-5), 40% medium (3)
  // For advanced: 50% hard (4-5), 50% medium (3)
  // For mixed: 33% each of easy, medium, hard

  const selected: Array<{ id: string; difficulty: number }> = [];

  if (difficulty === "expert") {
    const hard = shuffled.filter((q) => q.difficulty >= 4);
    const medium = shuffled.filter((q) => q.difficulty === 3);

    const hardCount = Math.ceil(count * 0.6);
    const mediumCount = count - hardCount;

    selected.push(...hard.slice(0, hardCount));
    selected.push(...medium.slice(0, mediumCount));
  } else if (difficulty === "advanced") {
    const hard = shuffled.filter((q) => q.difficulty >= 4);
    const medium = shuffled.filter((q) => q.difficulty === 3);

    const hardCount = Math.ceil(count * 0.5);
    const mediumCount = count - hardCount;

    selected.push(...hard.slice(0, hardCount));
    selected.push(...medium.slice(0, mediumCount));
  } else {
    // mixed
    const easy = shuffled.filter((q) => q.difficulty <= 2);
    const medium = shuffled.filter((q) => q.difficulty === 3);
    const hard = shuffled.filter((q) => q.difficulty >= 4);

    const eachCount = Math.ceil(count / 3);
    selected.push(...easy.slice(0, eachCount));
    selected.push(...medium.slice(0, eachCount));
    selected.push(...hard.slice(0, eachCount));
  }

  return selected.slice(0, count);
}
