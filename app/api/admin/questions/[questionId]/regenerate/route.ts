import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAIConfig, generateAICompletion } from "@/lib/ai-client";

export async function POST(
    req: NextRequest,
    { params }: { params: { questionId: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const question = await prisma.question.findUnique({
            where: { id: params.questionId },
            include: { options: true }
        });

        if (!question) {
            return NextResponse.json({ error: "Question not found" }, { status: 404 });
        }

        // Get AI Config - use 'question' generation config or 'verification' if preferred? 
        // 'question' task is suitable for generation.
        const aiConfig = await getAIConfig("question");

        const prompt = `
    The following multiple-choice question was flagged as "${question.verificationStatus || 'incorrect'}" during an audit.
    
    Original Question: ${question.question}
    Audit Note/Issue: ${question.verificationNote || "Improvement needed"}
    
    Please REGENERATE this question to fix the issues.
    Requirements:
    1. Clear and unambiguous question text.
    2. Exactly 4 options.
    3. Exactly ONE correct answer.
    4. Maintain the same difficulty and topic context.
    
    Return ONLY a valid JSON object with this format (no markdown):
    {
      "question": "New question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0, // Index 0-3 indicating the correct option
      "explanation": "Detailed explanation"
    }
    `;

        const response = await generateAICompletion(aiConfig, [
            { role: "system", content: "You are an expert exam content creator." },
            { role: "user", content: prompt }
        ], { maxTokens: 1500 });

        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error("AI response format error");
        }

        let newQ;
        try {
            newQ = JSON.parse(jsonMatch[0]);
        } catch (e) {
            throw new Error("Failed to parse AI JSON");
        }

        // Update DB
        await prisma.question.update({
            where: { id: params.questionId },
            data: {
                question: newQ.question,
                explanation: newQ.explanation,
                verificationStatus: 'pending', // Reset status
                verificationNote: null,
                verifiedAt: null
            }
        });

        // Replace options
        await prisma.questionOption.deleteMany({ where: { questionId: params.questionId } });

        for (let i = 0; i < newQ.options.length; i++) {
            await prisma.questionOption.create({
                data: {
                    questionId: params.questionId,
                    text: newQ.options[i],
                    isCorrect: i === newQ.correctAnswer,
                    order: i
                }
            });
        }

        // Return updated question
        const finalQ = await prisma.question.findUnique({
            where: { id: params.questionId },
            include: { options: true }
        });

        return NextResponse.json({ success: true, question: finalQ });

    } catch (error) {
        console.error("Regeneration error:", error);
        return NextResponse.json({ error: "Failed to regenerate" }, { status: 500 });
    }
}
