import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import OpenAI from "openai";
import { randomUUID } from "crypto";
import { withRateLimit } from "@/lib/rate-limit";
import { requireAdminAuth } from "@/lib/admin-guard";

const generateMockTestSchema = z.object({
  certificationId: z.string().min(1),
  totalQuestions: z.number().min(5).max(100).default(50),
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).default("medium"),
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface GeneratedQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export async function POST(req: NextRequest) {
  try {
    // Rate limiting - 10 AI requests per minute
    const rateLimitError = await withRateLimit(req, "aiGeneration");
    if (rateLimitError) return rateLimitError;

    // Admin authorization
    const authResult = await requireAdminAuth();
    if (!authResult.success) return authResult.error;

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
      where: { email: authResult.session.user.email },
    });

    // Get topics and concepts for context
    const topicsList = certification.topics
      .map((t) => `${t.name} (${t.concepts.map((c) => c.name).join(", ")})`)
      .join("\n");

    // Difficulty mapping for AI
    const difficultyMap = {
      easy: "beginner/foundational",
      medium: "intermediate/professional",
      hard: "advanced/expert",
      expert: "expert/mastery level",
    };

    // Count existing mock tests for this certification to generate sequential name
    const existingMocksCount = await prisma.mockTest.count({
      where: { certificationId: validatedData.certificationId }
    });

    const mockNumber = existingMocksCount + 1;
    const mockTestName = `Mock Test ${mockNumber}`; // e.g. "Mock Test 1"

    // Generate mock test description
    const descriptionResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: `Create a brief, professional description for a mock test for ${certification.name} certification.
          Difficulty Level: ${difficultyMap[validatedData.difficulty]}
          Number of Questions: ${validatedData.totalQuestions}
          The description should be 1-2 sentences highlighting the test's purpose, difficulty level, and what it covers.
          Return only the description, nothing else.`,
        },
      ],
      max_tokens: 150,
    });

    const mockTestDescription =
      descriptionResponse.choices[0]?.message?.content?.trim() ||
      `${validatedData.difficulty.charAt(0).toUpperCase() + validatedData.difficulty.slice(1)} level mock test for ${certification.name} with ${validatedData.totalQuestions} AI-generated questions`;

    // Generate questions using AI
    console.log(`Generating ${validatedData.totalQuestions} questions for ${certification.name}...`);

    const generatedQuestions = await generateQuestionsWithAI(
      certification.name,
      topicsList,
      validatedData.totalQuestions,
      validatedData.difficulty,
      difficultyMap[validatedData.difficulty]
    );

    if (generatedQuestions.length === 0) {
      return NextResponse.json(
        { error: "Failed to generate questions" },
        { status: 500 }
      );
    }

    // Save questions to database
    const savedQuestions = await saveGeneratedQuestions(
      generatedQuestions,
      validatedData.certificationId,
      validatedData.difficulty
    );

    // Create mock test using raw SQL (Prisma client workaround)
    const mockTestId = randomUUID();
    const questionIdArray = savedQuestions.map((q) => q.id);

    await prisma.$executeRaw`
      INSERT INTO "public"."mock_tests" 
      ("id", "certificationId", "name", "description", "totalQuestions", "timeLimit", "passingScore", "difficulty", "questionIds", "generatedBy", "isPublished", "createdAt", "updatedAt")
      VALUES 
      (${mockTestId}, ${validatedData.certificationId}, ${mockTestName}, ${mockTestDescription}, ${savedQuestions.length}, ${Math.ceil((savedQuestions.length / 60) * 90)}, 90, ${validatedData.difficulty}, ${questionIdArray}, ${user?.id || null}, true, NOW(), NOW())
    `;

    const mockTest = {
      id: mockTestId,
      certificationId: validatedData.certificationId,
      name: mockTestName,
      description: mockTestDescription,
      totalQuestions: savedQuestions.length,
      timeLimit: Math.ceil((savedQuestions.length / 60) * 90),
      passingScore: 90,
      difficulty: validatedData.difficulty,
      questionIds: questionIdArray,
      generatedBy: user?.id || null,
      isPublished: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return NextResponse.json(
      {
        success: true,
        mockTest,
        message: `Mock test created with ${savedQuestions.length} AI-generated questions`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    console.error("Error generating mock test:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to generate mock test",
      },
      { status: 500 }
    );
  }
}

async function generateQuestionsWithAI(
  certificationName: string,
  topicsList: string,
  totalQuestions: number,
  difficulty: string,
  difficultyLevel: string
): Promise<GeneratedQuestion[]> {
  try {
    const prompt = `Generate ${totalQuestions} multiple-choice questions for the ${certificationName} certification at ${difficultyLevel} difficulty level.

Topics and Concepts to cover:
${topicsList}

Requirements:
1. Each question should be realistic and based on actual exam patterns
2. Difficulty level: ${difficultyLevel}
3. Each question must have exactly 4 options (A, B, C, D)
4. Only ONE option should be correct
5. Include detailed explanations for each question
6. Questions should cover different topics and concepts
7. Make questions practical and scenario-based where possible

Return ONLY a valid JSON array with this exact format, no other text:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Detailed explanation of why this is correct and why others are wrong"
  }
]

Important: Return ONLY the JSON array, no markdown, no code blocks, no extra text.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    // Parse JSON response
    let questions: GeneratedQuestion[];
    try {
      // Try to extract JSON array from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON array found in response");
      }
      questions = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", content);
      throw new Error("Failed to parse generated questions");
    }

    // Validate questions
    const validatedQuestions = questions.filter((q) => {
      return (
        q.question &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.correctAnswer === "number" &&
        q.correctAnswer >= 0 &&
        q.correctAnswer < 4 &&
        q.explanation
      );
    });

    if (validatedQuestions.length === 0) {
      throw new Error("No valid questions generated");
    }

    return validatedQuestions.slice(0, totalQuestions);
  } catch (error) {
    console.error("Error generating questions with AI:", error);
    throw error;
  }
}

async function saveGeneratedQuestions(
  questions: GeneratedQuestion[],
  certificationId: string,
  difficulty: string
): Promise<Array<{ id: string }>> {
  try {
    const difficultyMap = {
      easy: 1,
      medium: 3,
      hard: 4,
      expert: 5,
    };

    // Get or create a default topic for AI-generated questions
    let topic = await prisma.topic.findFirst({
      where: {
        certificationId,
        name: "AI Generated Questions",
      },
    });

    if (!topic) {
      topic = await prisma.topic.create({
        data: {
          name: "AI Generated Questions",
          slug: "ai-generated-questions",
          certificationId,
          order: 999,
        },
      });
    }

    const savedQuestions = [];

    for (const q of questions) {
      // Create question
      const question = await prisma.question.create({
        data: {
          question: q.question,
          type: "multiple_choice",
          difficulty: difficultyMap[difficulty as keyof typeof difficultyMap] || 3,
          topicId: topic.id,
          certificationId,
          explanation: q.explanation,
          referenceLinks: [],
          createdBy: "ai-generated",
        },
      });

      // Create options
      for (let i = 0; i < q.options.length; i++) {
        await prisma.questionOption.create({
          data: {
            questionId: question.id,
            text: q.options[i],
            isCorrect: i === q.correctAnswer,
            order: i,
          },
        });
      }

      savedQuestions.push({ id: question.id });
    }

    return savedQuestions;
  } catch (error) {
    console.error("Error saving generated questions:", error);
    throw error;
  }
}
