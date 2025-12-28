import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
    request: NextRequest,
    { params }: { params: { mockTestId: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { mockTestId } = params;

        const mockTest = await prisma.mockTest.findUnique({
            where: { id: mockTestId },
        });

        if (!mockTest) {
            return NextResponse.json({ error: "Mock test not found" }, { status: 404 });
        }

        const questions = await prisma.question.findMany({
            where: {
                id: {
                    in: mockTest.questionIds,
                },
            },
            include: {
                options: {
                    orderBy: { order: "asc" },
                },
            },
        });

        // Sort questions based on the order in mockTest.questionIds
        const sortedQuestions = mockTest.questionIds
            .map(id => questions.find(q => q.id === id))
            .filter(q => q !== undefined);


        return NextResponse.json({
            questions: sortedQuestions,
            mockTest: {
                id: mockTest.id,
                name: mockTest.name,
                isPublished: mockTest.isPublished
            }
        });
    } catch (error) {
        console.error("Error fetching mock test questions:", error);
        return NextResponse.json({ error: "Failed to fetch questions" }, { status: 500 });
    }
}
