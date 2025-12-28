import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PUT(
    req: NextRequest,
    { params }: { params: { questionId: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { question, options, explanation } = await req.json();

        if (!question || !Array.isArray(options) || options.length !== 4) {
            return NextResponse.json({ error: "Invalid data" }, { status: 400 });
        }

        // Update question text
        await prisma.question.update({
            where: { id: params.questionId },
            data: {
                question: question,
                explanation: explanation,
                // Reset verification status if edited? Maybe "pending" again or "manually_verified"?
                // Let's set it to 'correct' assuming the admin fixed it, or 'pending' to re-verify.
                // User asked to reframe pending questions. Assuming fixed means correct.
                verificationStatus: "correct",
                verificationNote: "Manually edited and verified.",
                verifiedAt: new Date()
            }
        });

        // Update options
        // Since options have IDs, we need to know which to update, or delete all and recreate.
        // Recreating is safer for simple lists.

        // First, verify options data structure.
        // Expecting options: [{ id: "...", text: "...", isCorrect: boolean }] or just strings?
        // Let's assume full objects if IDs exist, else recreate.
        // Simpler approach: Delete all options for this question and recreate them.

        await prisma.questionOption.deleteMany({
            where: { questionId: params.questionId }
        });

        for (let i = 0; i < options.length; i++) {
            const opt = options[i];
            await prisma.questionOption.create({
                data: {
                    questionId: params.questionId,
                    text: opt.text,
                    isCorrect: opt.isCorrect,
                    order: i
                }
            });
        }

        return NextResponse.json({ success: true, message: "Question updated" });

    } catch (error) {
        console.error("Error updating question:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
