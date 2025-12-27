import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";

const createMockTestSchema = z.object({
  certificationId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  totalQuestions: z.number().min(5).max(100),
  timeLimit: z.number().optional(),
  passingScore: z.number().min(0).max(100).default(70),
  difficulty: z.enum(["advanced", "expert", "mixed"]).default("advanced"),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(req.url);
    const certificationId = searchParams.get("certificationId");

    if (!certificationId) {
      return NextResponse.json(
        { error: "Certification ID required" },
        { status: 400 }
      );
    }

    const mockTests = await prisma.mockTest.findMany({
      where: {
        certificationId,
        isPublished: true,
      },
      select: {
        id: true,
        name: true,
        description: true,
        totalQuestions: true,
        timeLimit: true,
        passingScore: true,
        difficulty: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(mockTests);
  } catch (error) {
    console.error("Error fetching mock tests:", error);
    return NextResponse.json(
      { error: "Failed to fetch mock tests" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await req.json();
    const validatedData = createMockTestSchema.parse(body);

    // Fetch questions with difficulty >= 3 (medium and above)
    const questions = await prisma.question.findMany({
      where: {
        certificationId: validatedData.certificationId,
        difficulty: {
          gte: validatedData.difficulty === "expert" ? 4 : 3,
        },
      },
      select: { id: true },
      take: validatedData.totalQuestions,
    });

    if (questions.length < validatedData.totalQuestions) {
      return NextResponse.json(
        {
          error: `Not enough questions available. Found ${questions.length}, need ${validatedData.totalQuestions}`,
        },
        { status: 400 }
      );
    }

    const mockTest = await prisma.mockTest.create({
      data: {
        certificationId: validatedData.certificationId,
        name: validatedData.name,
        description: validatedData.description,
        totalQuestions: validatedData.totalQuestions,
        timeLimit: validatedData.timeLimit,
        passingScore: validatedData.passingScore,
        difficulty: validatedData.difficulty,
        questionIds: questions.map((q) => q.id),
        generatedBy: user.id,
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
    console.error("Error creating mock test:", error);
    return NextResponse.json(
      { error: "Failed to create mock test" },
      { status: 500 }
    );
  }
}
