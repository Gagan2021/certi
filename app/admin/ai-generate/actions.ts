"use server";

import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAIConfig, generateAICompletion } from "@/lib/ai-client";

interface QuestionOption {
  text: string;
  isCorrect: boolean;
}

interface GeneratedQuestion {
  question: string;
  topic?: string;
  options: QuestionOption[];
  explanation: string;
  difficulty: number;
}

export async function generateQuestions(formData: FormData) {
  await requireAdmin();

  const certificationId = formData.get("certificationId") as string;
  const topicIds = formData.getAll("topicIds") as string[];
  const conceptIds = formData.getAll("conceptIds") as string[];
  const difficulty = parseInt(formData.get("difficulty") as string);
  const count = parseInt(formData.get("count") as string);
  const instructions = formData.get("instructions") as string;

  // Validate inputs
  if (!certificationId || topicIds.length === 0 || !count || isNaN(difficulty) || isNaN(count)) {
    return {
      success: false,
      message: "Please fill all required fields correctly",
    };
  }

  try {
    // Get certification and topic details
    const [certification, topics, concepts] = await Promise.all([
      prisma.certification.findUnique({
        where: { id: certificationId },
        select: { name: true },
      }),
      prisma.topic.findMany({
        where: { id: { in: topicIds } },
        select: { id: true, name: true },
      }),
      conceptIds.length > 0
        ? prisma.concept.findMany({
          where: { id: { in: conceptIds } },
          select: { name: true },
        })
        : Promise.resolve([]),
    ]);

    if (!certification || topics.length === 0) {
      return { success: false, message: "Invalid certification or topic(s)" };
    }

    // Build prompt
    const topicNames = topics.map((t) => t.name).join(", ");
    const conceptNames = concepts.map((c) => c.name).join(", ");

    // Detect certification level from name for appropriate question style
    const certName = certification.name.toLowerCase();
    let certLevel = "intermediate";
    let levelGuidance = "";

    if (
      certName.includes("fundamentals") ||
      certName.includes("foundation") ||
      certName.includes("essentials") ||
      certName.includes("cloud practitioner") ||
      certName.includes("az-900")
    ) {
      certLevel = "entry-level";
      levelGuidance = `This is an ENTRY-LEVEL certification. Questions should:
      - Focus on foundational concepts and definitions
      - Be clear and straightforward
      - Test basic understanding, not deep expertise
      - Include 1-2 plausible distractors and 1-2 clearly wrong options`;
    } else if (
      certName.includes("professional") ||
      certName.includes("specialty") ||
      certName.includes("expert") ||
      certName.includes("architect") ||
      certName.includes("cka") ||
      certName.includes("cks")
    ) {
      certLevel = "expert-level";
      levelGuidance = `This is a PROFESSIONAL/EXPERT certification. Questions should:
      - Be scenario-based with complex, real-world situations
      - Include multi-step troubleshooting scenarios
      - Have all plausible options that require deep knowledge to differentiate
      - Include constraints (budget, time, region) that affect the answer
      - Be 20-30% harder than actual exam to prepare users well`;
    } else {
      levelGuidance = `This is an ASSOCIATE-LEVEL certification. Questions should:
      - Mix foundational knowledge with practical application
      - Include some scenario-based questions
      - Have all plausible options using common misconceptions as distractors
      - Test real-world knowledge and best practices`;
    }

    const prompt = `Generate ${count} multiple choice questions for the ${certification.name} certification.
    
    CERTIFICATION LEVEL: ${certLevel.toUpperCase()}
    ${levelGuidance}
    
    Scope:
    - Topics: ${topicNames}
    ${conceptNames ? `- Key Concepts to test: ${conceptNames}` : ""}
    
    Difficulty level: ${difficulty}/5.
    ${instructions ? `Additional instructions: ${instructions}` : ""}
    
    Task:
    Create diverse questions covering the selected topics/concepts. Distribute questions across topics if multiple are selected.
    IMPORTANT: Questions must match the certification level - don't make entry-level questions too hard or expert-level questions too easy.

    Return a JSON array with this exact structure:
    [
      {
        "question": "Question text here",
        "topic": "Topic Name (must match one of the provided topics)",
        "options": [
          {"text": "Option A", "isCorrect": false},
          {"text": "Option B", "isCorrect": true},
          {"text": "Option C", "isCorrect": false},
          {"text": "Option D", "isCorrect": false}
        ],
        "explanation": "Explanation of why the correct answer is correct",
        "difficulty": ${difficulty}
      }
    ]

    Ensure:
    - Exactly 4 options per question
    - Only one correct answer per question
    - Questions are relevant and practical for the ${certLevel} exam
    - Options are plausible distractors appropriate for the certification level
    - Return ONLY valid JSON, no markdown formatting`;

    // Get AI Config
    const aiConfig = await getAIConfig("question");

    // Call AI API
    const responseContent = await generateAICompletion(aiConfig, [
      { role: "system", content: "You are an expert at creating certification exam questions. You MUST return ONLY a valid JSON array, no markdown code blocks, no explanations, no text before or after - just the raw JSON array starting with [ and ending with ]." },
      { role: "user", content: prompt }
    ], { maxTokens: 4000 });

    if (!responseContent) {
      return { success: false, message: "No response from AI" };
    }

    // Parse response - extract JSON array
    let questions: GeneratedQuestion[] = [];
    try {
      // Clean the response - remove markdown code blocks if present
      let cleanedContent = responseContent.trim();
      cleanedContent = cleanedContent.replace(/```json\n?/g, "").replace(/```\n?/g, "");

      const jsonMatch = cleanedContent.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      } else {
        try {
          const parsed = JSON.parse(cleanedContent);
          if (parsed.questions) questions = parsed.questions;
          else if (Array.isArray(parsed)) questions = parsed;
          else throw new Error("Invalid structure");
        } catch {
          throw new Error("Could not parse JSON");
        }
      }
    } catch (error: any) {
      console.error("JSON parse error:", error);
      console.error("Response content:", responseContent); // Keep for debugging
      return {
        success: false,
        message: `Failed to parse AI response: ${error.message}. Please try again or check the response format.`,
      };
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return {
        success: false,
        message: "No questions generated. The AI response was empty or invalid.",
      };
    }

    // Validate question structure
    const validQuestions = questions.filter((q) => {
      return (
        q.question &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.some((opt: any) => opt.isCorrect === true) &&
        q.explanation
      );
    });

    if (validQuestions.length === 0) {
      return {
        success: false,
        message: "Generated questions are invalid. Please try again.",
      };
    }

    // Save questions to database
    let savedCount = 0;
    const errors: string[] = [];

    // Create a map of topic names to IDs for easier lookup
    const topicMap = new Map(topics.map(t => [t.name.toLowerCase(), t.id]));
    // Fallback topic ID (first one selected)
    const defaultTopicId = topicIds[0];

    for (const q of validQuestions.slice(0, count)) {
      try {
        // Ensure exactly one correct answer
        const options = q.options.map((opt: any, index: number) => ({
          text: String(opt.text || ""),
          isCorrect: Boolean(opt.isCorrect),
          order: index,
        }));

        // Validate at least one correct option
        const hasCorrect = options.some((opt) => opt.isCorrect);
        if (!hasCorrect) {
          // Make first option correct if none is marked
          options[0].isCorrect = true;
        }

        // Determine topic ID: try to match AI returned topic name, else default
        let qTopicId = defaultTopicId;
        if (q.topic && topicMap.has(q.topic.toLowerCase())) {
          qTopicId = topicMap.get(q.topic.toLowerCase())!;
        }

        await prisma.question.create({
          data: {
            question: String(q.question || ""),
            topicId: qTopicId, // Use determined topic ID
            certificationId,
            difficulty: q.difficulty || difficulty,
            explanation: q.explanation ? String(q.explanation) : null,
            type: "multiple_choice",
            options: {
              create: options,
            },
            concepts: conceptIds.length > 0
              ? {
                create: conceptIds.map((conceptId) => ({
                  conceptId,
                })),
              }
              : undefined,
          },
        });
        savedCount++;
      } catch (error: any) {
        console.error("Error saving question:", error);
        errors.push(`Question "${q.question?.substring(0, 50)}...": ${error.message}`);
      }
    }

    if (savedCount === 0 && errors.length > 0) {
      return {
        success: false,
        message: `Failed to save questions: ${errors.join("; ")}`,
      };
    }

    revalidatePath("/admin/questions");
    revalidatePath("/mock-tests");
    revalidatePath("/certifications");
    revalidatePath("/");
    return {
      success: true,
      message: `Successfully generated and saved ${savedCount} question(s)`,
      count: savedCount,
    };
  } catch (error: any) {
    console.error("Error generating questions:", error);
    return {
      success: false,
      message: error.message || "Failed to generate questions",
    };
  }
}

