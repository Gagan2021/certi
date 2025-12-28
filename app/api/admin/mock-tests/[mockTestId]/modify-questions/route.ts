import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(
    req: NextRequest,
    { params }: { params: { mockTestId: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { questionId, action } = await req.json(); // action: "remove" | "add" (add might be future use)

        const mockTest = await prisma.mockTest.findUnique({
            where: { id: params.mockTestId },
        });

        if (!mockTest) {
            return NextResponse.json({ error: "Mock test not found" }, { status: 404 });
        }

        if (action === "remove") {
            // Filter out the question ID
            const updatedQuestionIds = mockTest.questionIds.filter(id => id !== questionId);

            await prisma.mockTest.update({
                where: { id: params.mockTestId },
                data: {
                    questionIds: updatedQuestionIds,
                    totalQuestions: updatedQuestionIds.length
                }
            });

            return NextResponse.json({ success: true, message: "Question removed" });
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 });

    } catch (error) {
        console.error("Error modifying mock test questions:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
