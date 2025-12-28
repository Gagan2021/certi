import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { randomUUID } from "crypto";
import { withRateLimit } from "@/lib/rate-limit";
import { getAIConfig, generateAICompletion } from "@/lib/ai-client";

const generateMockTestSchema = z.object({
  certificationId: z.string().min(1),
  totalQuestions: z.number().min(5).max(100).default(50),
  difficulty: z.enum(["easy", "medium", "hard", "expert", "mixed"]).default("medium"),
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

    // Get topics and concepts for context
    const topicsList = certification.topics
      .map((t) => `${t.name} (${t.concepts.map((c) => c.name).join(", ")})`)
      .join("\n");

    // Difficulty mapping for AI
    const difficultyMap: Record<string, string> = {
      easy: "beginner/foundational",
      medium: "intermediate/professional",
      hard: "advanced/expert",
      expert: "expert/mastery level",
      mixed: "mixed difficulty levels",
    };

    // Count existing mock tests for this certification to generate sequential name
    const existingMocksCount = await prisma.mockTest.count({
      where: { certificationId: validatedData.certificationId }
    });

    const mockNumber = existingMocksCount + 1;
    let mockTestName = `Mock Test ${mockNumber}`; // e.g. "Mock Test 1"

    // Get AI Config
    const aiConfig = await getAIConfig("mock");

    // Generate mock test description
    let mockTestDescription = `${validatedData.difficulty.charAt(0).toUpperCase() + validatedData.difficulty.slice(1)} level mock test for ${certification.name} with ${validatedData.totalQuestions} AI-generated questions`;

    try {
      const description = await generateAICompletion(aiConfig, [
        {
          role: "user",
          content: `Create a brief, professional description for a mock test for ${certification.name} certification.
            Difficulty Level: ${difficultyMap[validatedData.difficulty]}
            Number of Questions: ${validatedData.totalQuestions}
            The description should be 1-2 sentences highlighting the test's purpose, difficulty level, and what it covers.
            Return only the description, nothing else.`
        }
      ], { maxTokens: 150 });

      if (description) {
        mockTestDescription = description.trim();
      }
    } catch (e) {
      console.warn("Failed to generate description with AI, using default.", e);
    }

    // Generate questions using AI
    console.log(`Generating ${validatedData.totalQuestions} questions for ${certification.name}...`);

    const generatedQuestions = await generateQuestionsWithAI(
      aiConfig,
      certification.name,
      certification.topics,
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
    // ... rest of the function ...

    // (Note: ensure saveGeneratedQuestions is compatible or updated if needed, but it takes GeneratedQuestion[] which we will return)
    const savedQuestions = await saveGeneratedQuestions(
      generatedQuestions,
      validatedData.certificationId,
      validatedData.difficulty
    );

    // ... create mock test ...
    const mockTestId = randomUUID();
    const questionIdArray = savedQuestions.map((q) => q.id);

    const mockTest = await prisma.mockTest.create({
      data: {
        certificationId: validatedData.certificationId,
        name: mockTestName,
        description: mockTestDescription,
        totalQuestions: savedQuestions.length,
        timeLimit: Math.ceil((savedQuestions.length / 60) * 90),
        passingScore: 70, // Standard passing score
        difficulty: validatedData.difficulty,
        questionIds: questionIdArray,
        generatedBy: user?.id,
        isPublished: false,
      }
    });

    return NextResponse.json(
      {
        success: true,
        mockTest,
        message: `Mock test created with ${savedQuestions.length} AI-generated questions`,
      },
      { status: 201 }
    );
  } catch (error) {
    // ... error handling ...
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
  aiConfig: any,
  certificationName: string,
  topics: any[],
  totalQuestions: number,
  difficulty: string,
  difficultyLevel: string
): Promise<GeneratedQuestion[]> {
  const generatedQuestions: GeneratedQuestion[] = [];
  const BATCH_SIZE = 5;

  // 1. Flatten Topics & Concepts to create a detailed curriculum
  // Format: { topicName: string, conceptName: string }
  let conceptPool: Array<{ topicName: string; conceptName: string }> = [];

  topics.forEach(t => {
    if (t.concepts && t.concepts.length > 0) {
      t.concepts.forEach((c: any) => {
        conceptPool.push({ topicName: t.name, conceptName: c.name });
      });
    } else {
      // Fallback if topic has no concepts
      conceptPool.push({ topicName: t.name, conceptName: "Core Principles" });
    }
  });

  // Shuffle the pool to ensure random coverage
  // Fisher-Yates shuffle
  for (let i = conceptPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [conceptPool[i], conceptPool[j]] = [conceptPool[j], conceptPool[i]];
  }

  // 2. Select Targets for this specific Mock Test
  const targets: Array<{ topicName: string; conceptName: string }> = [];
  for (let i = 0; i < totalQuestions; i++) {
    // Cycle through the pool if we need more questions than concepts
    targets.push(conceptPool[i % conceptPool.length]);
  }

  // Helper to process a single question generation
  const generateSingleQuestion = async (target: { topicName: string, conceptName: string }): Promise<GeneratedQuestion | null> => {
    try {
      const prompt = JSON.stringify({
        system_instruction: {
          role: "Senior Certification Instructor & Exam Setter",
          tone: "Strict, Technical, No-Fluff, Detail-Oriented",
          objective: `Prepare the user for ${certificationName} by generating content that is 30% HARDER than the actual exam. Focus on deep internal logic, failing scenarios, and edge cases. Make distractors EXTREMELY confusing - they should look 99% correct but fail on a technicality.`
        },
        user_request: {
          target_exam: certificationName,
          target_topic: target.topicName,
          specific_concept_focus: target.conceptName,
          difficulty_level: difficultyLevel,
          request_type: "COMPLEX_SCENARIO_ONLY"
        },
        generation_rules: {
          length_constraint: "The scenario MUST be 4-6 lines long. Provide rich context, constraints, and environmental details.",
          question_style: "NO direct questions. Use 'Given this scenario, what is the optimal solution?' format.",
          depth_control: {
            include_basic_definition: false, // Skip basics, we need advanced
            include_architecture_diagram_description: true,
            include_hard_limits_quotas: true,
            include_confusing_similar_services: true
          },
          question_logic: {
            scenario_complexity: "Extremely High (Multi-step troubleshooting with constraint conflict)",
            distractor_quality: "All options must feel like 'The Right Answer' to a junior engineer. Use common misconceptions, deprecated features, or subtle configuration errors. NO obvious wrong answers (like 'Restart the server').",
            twist_factor: "Mandatory: Include at least one constraint (budget, time, region, legacy compatibility) that rules out the standard 'best practice' answer."
          }
        },
        output_format: {
          requirement: "Return ONLY a valid JSON object. No markdown formatting, no code blocks, no intro/outro text.",
          response_structure: {
            concept_breakdown: `In-depth analysis of ${target.conceptName} within ${target.topicName}.`,
            critical_edge_cases: "List of 3-4 scenarios where this service/concept fails or behaves unexpectedly.",
            exam_trap_alert: "What specific keywords (or lack thereof) changes the answer?",
            practice_question: {
              scenario: "A 4-6 line complex real-world problem statement involving architecture, failure, or security constraints. (Must be a string)",
              options: ["A", "B", "C", "D"],
              correct_answer: "Option X",
              justification: "Why X is correct AND why others are wrong (technical reasoning)."
            }
          }
        }
      });

      const content = await generateAICompletion(aiConfig, [
        { role: "user", content: prompt }
      ], { maxTokens: 2500 }); // Increased tokens for longer scenarios

      if (!content) return null;

      // Robust JSON Extraction
      let text = content.trim();
      text = text.replace(/```json\n?/g, "").replace(/```\n?/g, "");

      let jsonString = text;
      const firstOpen = text.indexOf('{');
      const lastClose = text.lastIndexOf('}');

      if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
        jsonString = text.substring(firstOpen, lastClose + 1);
      }

      let data;
      try {
        data = JSON.parse(jsonString);
      } catch (e) {
        console.warn("JSON Parse Error on content:", jsonString.substring(0, 200) + "...");
        return null;
      }

      // Normalize structure (AI sometimes omits the outer "response_structure" key)
      let pq, meta;
      if (data?.response_structure?.practice_question) {
        pq = data.response_structure.practice_question;
        meta = data.response_structure;
      } else if (data?.practice_question) {
        pq = data.practice_question;
        meta = data;
      } else {
        return null;
      }

      // Map Correct Answer "Option A" -> 0
      let answerIdx = 0;
      if (typeof pq.correct_answer === 'string') {
        const lower = pq.correct_answer.toLowerCase();
        if (lower.includes('option a') || lower.startsWith('a')) answerIdx = 0;
        else if (lower.includes('option b') || lower.startsWith('b')) answerIdx = 1;
        else if (lower.includes('option c') || lower.startsWith('c')) answerIdx = 2;
        else if (lower.includes('option d') || lower.startsWith('d')) answerIdx = 3;
        else {
          const idx = pq.options.findIndex((o: string) => o === pq.correct_answer);
          if (idx !== -1) answerIdx = idx;
        }
      }

      // Combine metadata for rich explanation
      const richExplanation = `
### Concept Breakdown
${meta.concept_breakdown || 'Advanced concept analysis provided.'}

### Critical Edge Cases
${meta.critical_edge_cases || 'Specific edge cases and failure modes.'}

### Exam Trap Alert
${meta.exam_trap_alert || 'Watch out for specific constraints.'}

### Answer Justification
${pq.justification}
        `.trim();

      return {
        question: pq.scenario,
        options: pq.options,
        correctAnswer: answerIdx,
        explanation: richExplanation
      };

    } catch (e) {
      console.warn("Failed to generate single question", e);
      return null;
    }
  };

  // Loop to generate questions
  for (let i = 0; i < totalQuestions; i += BATCH_SIZE) {
    const batchPromises = [];
    for (let j = 0; j < BATCH_SIZE && i + j < totalQuestions; j++) {
      // Use our pre-calculated targets
      const target = targets[i + j];
      batchPromises.push(generateSingleQuestion(target));
    }

    const results = await Promise.all(batchPromises);
    results.forEach(q => {
      if (q) generatedQuestions.push(q);
    });
  }

  return generatedQuestions;
}

async function saveGeneratedQuestions(
  questions: GeneratedQuestion[],
  certificationId: string,
  difficulty: string
): Promise<Array<{ id: string }>> {
  try {
    const difficultyMap: Record<string, number> = {
      easy: 1,
      medium: 3,
      hard: 4,
      expert: 5,
      mixed: 3,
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
          difficulty: difficultyMap[difficulty] || 3,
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
