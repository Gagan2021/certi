import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAIConfig, generateAICompletion } from "@/lib/ai-client";

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { questionId, questionIds } = body;

        const idsToVerify = questionIds || (questionId ? [questionId] : []);

        if (idsToVerify.length === 0) {
            return NextResponse.json({ error: "Missing questionId or questionIds" }, { status: 400 });
        }

        // specific questions fetch
        const questions = await prisma.question.findMany({
            where: { id: { in: idsToVerify } },
            include: { options: true }
        });

        if (questions.length === 0) {
            return NextResponse.json({ error: "Questions not found" }, { status: 404 });
        }

        const questionsText = questions.map((q, index) => {
            const correctOption = q.options.find(o => o.isCorrect);
            const otherOptions = q.options.filter(o => !o.isCorrect);
            return `
        ---
        ID: ${q.id}
        Question ${index + 1}: ${q.question}
        Marked Correct Answer: ${correctOption?.text || "NONE MARKED"}
        Other Options:
        ${otherOptions.map((o, i) => `${i + 1}. ${o.text}`).join("\n")}
        `;
        }).join("\n");

        const prompt = `
    Analyze the following multiple-choice questions for correctness.
    
    ${questionsText}
    
    Task for EACH question:
    1. Verify if the "Marked Correct Answer" is indeed the correct answer.
    2. Check if the question text is clear and unambiguous.
    3. Check if there are duplicate correct answers or no correct answers.
    
    Return ONLY a JSON ARRAY of objects with this format:
    [
      {
         "id": "question_id_from_input",
         "status": "correct" | "incorrect" | "ambiguous",
         "explanation": "Detailed explanation...",
         "suggestedCorrection": "If incorrect, provide correction. Else null."
      }
    ]
    `;

        // Use AI Config for Verification
        const aiConfig = await getAIConfig("verification");

        // Increase tokens for batch
        const response = await generateAICompletion(aiConfig, [
            { role: "system", content: "You are an expert exam auditor. authentic and strict." },
            { role: "user", content: prompt }
        ], { maxTokens: 4000 });

        const jsonMatch = response.match(/\[[\s\S]*\]/);
        let results = [];

        if (jsonMatch) {
            try {
                results = JSON.parse(jsonMatch[0]);
            } catch (e) {
                console.error("JSON Parse Error", e);
                // Fallback for single object if AI messed up array format for single item
                const singleMatch = response.match(/\{[\s\S]*\}/);
                if (singleMatch && idsToVerify.length === 1) {
                    const single = JSON.parse(singleMatch[0]);
                    if (!single.id) single.id = idsToVerify[0]; // Attach ID if missing
                    results = [single];
                }
            }
        }

        // Persist results
        const savedResults = [];
        for (const res of results) {
            if (res.id && res.status) {
                await prisma.question.update({
                    where: { id: res.id },
                    data: {
                        verificationStatus: res.status,
                        verificationNote: res.explanation,
                        verifiedAt: new Date(),
                    }
                });
                savedResults.push(res);
            }
        }

        // Should return result object or array depending on input? 
        // Let's standardise to returning 'results' array
        return NextResponse.json({ results: savedResults });

    } catch (error: any) {
        console.error("Verification error:", error);

        // Check for billing/quota errors
        const errorMessage = error?.message || error?.error?.message || "";
        if (
            errorMessage.includes("credit balance") ||
            errorMessage.includes("quota") ||
            errorMessage.includes("billing") ||
            error?.status === 402
        ) {
            return NextResponse.json({
                error: "AI service quota exceeded. Please check your API billing or try again later.",
                details: "The AI provider's credit balance is too low. Contact admin to add credits."
            }, { status: 503 });
        }

        return NextResponse.json({ error: "Failed to verify questions. Please try again." }, { status: 500 });
    }
}
