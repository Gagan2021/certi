"use server";

import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";
import { revalidatePath } from "next/cache";

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  })
  : null;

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

  // Check if OpenAI API key is set
  if (!openai || !process.env.OPENAI_API_KEY) {
    return {
      success: false,
      message: "OpenAI API key is not configured. Please set OPENAI_API_KEY in .env file",
    };
  }

  const certificationId = formData.get("certificationId") as string;
  const topicIds = formData.getAll("topicIds") as string[]; // Changed to topicIds (array)
  const conceptIds = formData.getAll("conceptIds") as string[];
  const difficulty = parseInt(formData.get("difficulty") as string);
  const count = parseInt(formData.get("count") as string);
  const instructions = formData.get("instructions") as string;

  // Validate inputs
  if (!certificationId || topicIds.length === 0 || !count || isNaN(difficulty) || isNaN(count)) { // Updated validation
    return {
      success: false,
      message: "Please fill all required fields correctly",
    };
  }

  try {
    // Get certification and topic details
    const [certification, topics, concepts] = await Promise.all([ // Changed 'topic' to 'topics'
      prisma.certification.findUnique({
        where: { id: certificationId },
        select: { name: true },
      }),
      prisma.topic.findMany({ // Changed to findMany
        where: { id: { in: topicIds } }, // Use topicIds array
        select: { id: true, name: true }, // Select id and name
      }),
      conceptIds.length > 0
        ? prisma.concept.findMany({
          where: { id: { in: conceptIds } },
          select: { name: true },
        })
        : Promise.resolve([]),
    ]);

    if (!certification || topics.length === 0) { // Updated validation
      return { success: false, message: "Invalid certification or topic(s)" };
    }

    // Build prompt
    const topicNames = topics.map((t) => t.name).join(", "); // Get topic names
    const conceptNames = concepts.map((c) => c.name).join(", ");

    const prompt = `Generate ${count} multiple choice questions for the ${certification.name} certification.
    
    Scope:
    - Topics: ${topicNames}
    ${conceptNames ? `- Key Concepts to test: ${conceptNames}` : ""}
    
    Difficulty level: ${difficulty}/5.
    ${instructions ? `Additional instructions: ${instructions}` : ""}
    
    Task:
    Create diverse questions covering the selected topics/concepts. Distribute questions across topics if multiple are selected.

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
    - Questions are relevant and practical
    - Options are plausible distractors
    - Return ONLY valid JSON, no markdown formatting`;

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert at creating certification exam questions. You MUST return ONLY a valid JSON array, no markdown code blocks, no explanations, no text before or after - just the raw JSON array starting with [ and ending with ].",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const responseContent = completion.choices[0]?.message?.content;
    if (!responseContent) {
      return { success: false, message: "No response from OpenAI" };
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

    for (const q of validQuestions.slice(0, count)) { // Use validQuestions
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
    return {
      success: true,
      message: `Successfully generated and saved ${savedCount} question(s)`,
      count: savedCount,
    };
  } catch (error: any) {
    console.error("Error generating questions:", error);

    // Provide more specific error messages
    let errorMessage = "Failed to generate questions";

    if (error.message?.includes("API key")) {
      errorMessage = "Invalid OpenAI API key. Please check your .env file.";
    } else if (error.message?.includes("rate limit")) {
      errorMessage = "OpenAI API rate limit exceeded. Please try again later.";
    } else if (error.message?.includes("insufficient_quota")) {
      errorMessage = "OpenAI API quota exceeded. Please check your account balance.";
    } else if (error.message) {
      errorMessage = error.message;
    }

    return {
      success: false,
      message: errorMessage,
    };
  }
}

