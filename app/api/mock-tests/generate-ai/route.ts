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
  // Difficulty is now optional - will be auto-determined from certification name
  difficulty: z.enum(["easy", "medium", "hard", "expert", "mixed"]).optional(),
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

    // AUTO-DETECT DIFFICULTY FROM CERTIFICATION NAME
    // This ensures questions match the actual exam level
    function detectDifficultyFromCertification(certName: string): "easy" | "medium" | "hard" | "expert" {
      const name = certName.toLowerCase();

      // Beginner/Entry Level Patterns
      if (
        name.includes("fundamentals") ||
        name.includes("foundation") ||
        name.includes("essentials") ||
        name.includes("cloud practitioner") ||
        name.includes("az-900") ||
        name.includes("clf-c0") || // AWS Cloud Practitioner
        name.includes("basic") ||
        name.includes("entry") ||
        name.includes("beginner")
      ) {
        return "easy";
      }

      // Intermediate/Associate Level Patterns
      if (
        name.includes("associate") ||
        name.includes("administrator") ||
        name.includes("developer") ||
        name.includes("az-104") ||
        name.includes("az-204") ||
        name.includes("saa-c0") || // AWS Solutions Architect Associate
        name.includes("dva-c0") || // AWS Developer Associate
        name.includes("soa-c0") || // AWS SysOps Associate
        name.includes("ckad") ||   // Kubernetes Application Developer
        name.includes("intermediate")
      ) {
        return "medium";
      }

      // Advanced/Professional Level Patterns
      if (
        name.includes("professional") ||
        name.includes("specialty") ||
        name.includes("expert") ||
        name.includes("architect") ||
        name.includes("az-305") ||
        name.includes("az-400") ||
        name.includes("sap-c0") || // AWS Solutions Architect Professional
        name.includes("dop-c0") || // AWS DevOps Professional
        name.includes("cka") ||    // Kubernetes Administrator
        name.includes("cks") ||    // Kubernetes Security
        name.includes("advanced") ||
        name.includes("senior")
      ) {
        return "expert";
      }

      // Default to medium (most common exam level)
      return "medium";
    }

    // Use provided difficulty OR auto-detect from certification name
    const difficulty = validatedData.difficulty || detectDifficultyFromCertification(certification.name);

    // Get user for tracking
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    // Get topics and concepts for context
    const topicsList = certification.topics
      .map((t: { name: string; concepts: { name: string }[] }) => `${t.name} (${t.concepts.map((c: { name: string }) => c.name).join(", ")})`)
      .join("\n");

    // Difficulty mapping for AI prompt
    const difficultyMap: Record<string, string> = {
      easy: "beginner/foundational - suitable for entry-level certification exams",
      medium: "intermediate/associate - suitable for associate-level certification exams",
      hard: "advanced/professional - suitable for professional-level certification exams",
      expert: "expert/mastery - suitable for specialty and architect-level certification exams",
      mixed: "mixed difficulty levels covering beginner to expert",
    };

    // Count existing mock tests for this certification to generate sequential name
    const existingMocksCount = await prisma.mockTest.count({
      where: { certificationId: validatedData.certificationId }
    });

    const mockNumber = existingMocksCount + 1;
    let mockTestName = `Mock Test ${mockNumber}`; // e.g. "Mock Test 1"

    // Get AI Config
    const aiConfig = await getAIConfig("mock");

    // Generate mock test description with detected difficulty
    let mockTestDescription = `${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} level mock test for ${certification.name} with ${validatedData.totalQuestions} AI-generated questions`;

    try {
      const description = await generateAICompletion(aiConfig, [
        {
          role: "user",
          content: `Create a brief, professional description for a mock test for ${certification.name} certification.
            Difficulty Level: ${difficultyMap[difficulty]}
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
    console.log(`Generating ${validatedData.totalQuestions} questions for ${certification.name} at ${difficulty} level...`);

    const generatedQuestions = await generateQuestionsWithAI(
      aiConfig,
      certification.name,
      certification.topics,
      validatedData.totalQuestions,
      difficulty,
      difficultyMap[difficulty],
      validatedData.certificationId // Pass certificationId for duplicate checking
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
      difficulty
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
        difficulty: difficulty,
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
  difficultyLevel: string,
  certificationId: string // Added for duplicate checking
): Promise<GeneratedQuestion[]> {
  const generatedQuestions: GeneratedQuestion[] = [];
  const BATCH_SIZE = 5;

  // DUPLICATE PREVENTION: Fetch existing questions for this certification
  const existingQuestions = await prisma.question.findMany({
    where: { certificationId },
    select: { question: true },
  });

  // Create a Set of normalized question texts for O(1) lookup
  const existingQuestionSet = new Set(
    existingQuestions.map((q: { question: string }) => normalizeQuestion(q.question))
  );

  // Also track questions generated in this batch to avoid duplicates within the batch
  const batchQuestionSet = new Set<string>();

  // Helper function to normalize question text for comparison
  function normalizeQuestion(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, ' ')        // Normalize whitespace
      .trim()
      .substring(0, 150);          // Compare first 150 chars for performance
  }

  // Helper function to check if question is unique
  function isUniqueQuestion(questionText: string): boolean {
    const normalized = normalizeQuestion(questionText);

    // Check against existing database questions
    if (existingQuestionSet.has(normalized)) {
      return false;
    }

    // Check against questions generated in this batch
    if (batchQuestionSet.has(normalized)) {
      return false;
    }

    return true;
  }

  console.log(`Found ${existingQuestions.length} existing questions for deduplication`);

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
      // Dynamic prompt adjustments based on certification difficulty
      const isEntryLevel = difficulty === "easy";
      const isExpertLevel = difficulty === "expert" || difficulty === "hard";

      const complexitySettings = {
        easy: {
          objective: `Generate VERY BASIC BEGINNER-FRIENDLY questions for ${certificationName} (entry-level/fundamentals certification). 
          
CRITICAL RULES FOR EASY DIFFICULTY:
- Questions should test BASIC DEFINITIONS and CORE CONCEPTS ONLY
- NO complex scenarios, NO multi-step problems, NO troubleshooting
- Questions should be answerable by someone who just started learning (1-2 weeks of study)
- Focus on "What is X?", "Which service does Y?", "What is the purpose of Z?" type questions
- DO NOT include advanced features, edge cases, or architecture decisions
- Keep everything SIMPLE and INTRODUCTORY`,
          scenario_complexity: "Very Low (Single concept, direct question)",
          distractor_quality: `CRITICAL: ALL 4 OPTIONS MUST SEEM CORRECT TO A BEGINNER.
- Each option should be a real service/feature/concept that exists
- Distractors should be services that do SIMILAR but NOT EXACTLY what the question asks
- Use services from the SAME category (e.g., all storage services, all compute services)
- User should THINK before answering, not immediately spot the wrong ones
- Example: If asking about object storage, distractors could be EFS, EBS, Glacier - all real storage services`,
          length_constraint: "Question MUST be 1-2 lines MAX. No scenarios, no complex setups. Just a straightforward question.",
          include_basic_definition: true,
          hardness_modifier: "MUCH EASIER than"
        },
        medium: {
          objective: `Prepare the user for ${certificationName} (associate-level certification). Generate questions that test practical application and intermediate knowledge. Include some scenario-based questions.`,
          scenario_complexity: "Moderate-High (Multi-aspect problem with some constraints)",
          distractor_quality: `CRITICAL: ALL 4 OPTIONS MUST SEEM LIKE THE RIGHT ANSWER.
- Every option should be a valid solution for SOME scenario, just not THIS specific scenario
- Use common misconceptions and frequently confused services
- Distractors should be what a candidate who studied 50% of the material would pick
- No obviously wrong options like "Restart the server" or made-up services`,
          length_constraint: "The scenario should be 3-4 lines. Provide practical context.",
          include_basic_definition: false,
          hardness_modifier: "10% HARDER than"
        },
        hard: {
          objective: `Prepare the user for ${certificationName} (professional-level certification). Generate advanced questions that test deep understanding, architecture decisions, and troubleshooting skills.`,
          scenario_complexity: "High (Multi-step troubleshooting with constraints)",
          distractor_quality: `CRITICAL: ALL 4 OPTIONS MUST FEEL LIKE 'THE RIGHT ANSWER' TO AN INTERMEDIATE ENGINEER.
- Use subtle configuration differences that change behavior
- Include deprecated features that USED to be correct
- Every option should work in a SLIGHTLY different scenario
- Distractors should require deep knowledge to eliminate`,
          length_constraint: "The scenario MUST be 4-5 lines long. Provide rich context and environmental details.",
          include_basic_definition: false,
          hardness_modifier: "20% HARDER than"
        },
        expert: {
          objective: `Prepare the user for ${certificationName} (specialty/expert-level certification). Generate questions that are 30% HARDER than the actual exam. Focus on deep internal logic, failing scenarios, edge cases, and architectural trade-offs.`,
          scenario_complexity: "Extremely High (Multi-step troubleshooting with constraint conflict)",
          distractor_quality: `CRITICAL: ALL 4 OPTIONS MUST APPEAR CORRECT EVEN TO EXPERIENCED ENGINEERS.
- All options must be architecturally sound approaches
- The difference should be in subtle requirements or edge cases mentioned in the scenario
- Use options that are correct for 95% of cases but fail for THIS specific constraint
- Expert-level trap: options that work but violate a constraint mentioned in the question
- NO obvious wrong answers - every option must require careful analysis`,
          length_constraint: "The scenario MUST be 4-6 lines long. Provide rich context, constraints, and environmental details.",
          include_basic_definition: false,
          hardness_modifier: "30% HARDER than"
        }
      };

      const settings = complexitySettings[difficulty as keyof typeof complexitySettings] || complexitySettings.medium;

      const prompt = JSON.stringify({
        system_instruction: {
          role: "Senior Certification Instructor & Exam Setter",
          tone: isEntryLevel ? "Encouraging, Clear, Educational" : "Strict, Technical, No-Fluff, Detail-Oriented",
          objective: settings.objective
        },
        user_request: {
          target_exam: certificationName,
          target_topic: target.topicName,
          specific_concept_focus: target.conceptName,
          difficulty_level: difficultyLevel,
          certification_tier: difficulty.toUpperCase(),
          request_type: isEntryLevel ? "BASIC_DEFINITION_ONLY" : "COMPLEX_SCENARIO_ONLY",
          strict_rules_for_easy: isEntryLevel ? [
            "DO NOT use scenarios or real-world situations",
            "DO NOT test troubleshooting or problem-solving skills",
            "ONLY test basic knowledge like 'What is X?' or 'Which service provides Y?'",
            "Question MUST be answerable by a complete beginner",
            "Keep question to 1-2 sentences MAXIMUM",
            "Options should include 2 obviously wrong answers"
          ] : undefined
        },
        generation_rules: {
          length_constraint: settings.length_constraint,
          question_style: isEntryLevel
            ? "SIMPLE DIRECT QUESTIONS ONLY. Examples: 'What is the purpose of...?', 'Which AWS service is used for...?', 'What does X stand for?'. NO scenarios. NO 'A company wants to...' type questions. JUST ASK DIRECTLY."
            : "NO direct questions. Use 'Given this scenario, what is the optimal solution?' format.",
          depth_control: {
            include_basic_definition: settings.include_basic_definition,
            include_architecture_diagram_description: !isEntryLevel,
            include_hard_limits_quotas: !isEntryLevel,
            include_confusing_similar_services: !isEntryLevel // Don't confuse beginners
          },
          question_logic: {
            scenario_complexity: settings.scenario_complexity,
            distractor_quality: settings.distractor_quality,
            twist_factor: isEntryLevel ? "NONE - Keep it straightforward for beginners" : (isExpertLevel ? "Mandatory: Include at least one constraint (budget, time, region, legacy compatibility) that rules out the standard 'best practice' answer." : "Optional: Add subtle complexity if appropriate.")
          }
        },
        output_format: {
          requirement: "Return ONLY a valid JSON object. No markdown formatting, no code blocks, no intro/outro text.",
          response_structure: {
            concept_breakdown: isEntryLevel
              ? `Simple explanation of ${target.conceptName} - what it is and why it matters.`
              : `In-depth analysis of ${target.conceptName} within ${target.topicName}.`,
            critical_edge_cases: isEntryLevel ? "2-3 key points a beginner should remember." : "List of 3-4 scenarios where this service/concept fails or behaves unexpectedly.",
            exam_trap_alert: isEntryLevel ? "Common misconceptions beginners have about this topic." : "What specific keywords (or lack thereof) changes the answer?",
            practice_question: {
              scenario: isEntryLevel
                ? "A simple 1-line question asking about a basic concept or definition. Example: 'Which AWS service is used for object storage?' (Must be a string)"
                : "A 4-6 line complex real-world problem statement involving architecture, failure, or security constraints. (Must be a string)",
              options: ["A", "B", "C", "D"],
              correct_answer: "Option X",
              justification: isEntryLevel
                ? "Brief explanation of why the correct answer is right."
                : "Why X is correct AND why others are wrong (technical reasoning)."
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

  // Loop to generate questions with retry for duplicates
  let retryCount = 0;
  const maxRetries = 3; // Max retries for the entire batch

  for (let i = 0; i < totalQuestions; i += BATCH_SIZE) {
    const batchPromises = [];
    for (let j = 0; j < BATCH_SIZE && i + j < totalQuestions; j++) {
      // Use our pre-calculated targets
      const target = targets[i + j];
      batchPromises.push(generateSingleQuestion(target));
    }

    const results = await Promise.all(batchPromises);

    // Filter and add unique questions only
    for (const q of results) {
      if (q && isUniqueQuestion(q.question)) {
        // Add to batch set to prevent duplicates within this generation
        batchQuestionSet.add(normalizeQuestion(q.question));
        generatedQuestions.push(q);
      } else if (q) {
        console.log(`Duplicate question detected and skipped: "${q.question.substring(0, 50)}..."`);
      }
    }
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
