import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAPI } from "@/lib/admin-auth";

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ mockTestId: string }> }
) {
    try {
        const { mockTestId } = await params;
        const authResult = await requireAdminAPI();
        if ('error' in authResult) {
            return NextResponse.json(authResult.error, { status: authResult.status });
        }

        const { questionId, action } = await req.json(); // action: "remove" | "add" (add might be future use)

        const mockTest = await prisma.mockTest.findUnique({
            where: { id: mockTestId },
        });

        if (!mockTest) {
            return NextResponse.json({ error: "Mock test not found" }, { status: 404 });
        }

        if (action === "remove") {
            // Filter out the question ID
            const updatedQuestionIds = mockTest.questionIds.filter(id => id !== questionId);

            await prisma.mockTest.update({
                where: { id: mockTestId },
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
