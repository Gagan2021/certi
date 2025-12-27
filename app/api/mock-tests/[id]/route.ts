import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const mockTest = await prisma.mockTest.findUnique({
      where: { id: params.id },
      include: {
        certification: {
          select: { id: true, name: true },
        },
      },
    });

    if (!mockTest) {
      return NextResponse.json(
        { error: "Mock test not found" },
        { status: 404 }
      );
    }

    // Fetch questions
    const questions = await prisma.question.findMany({
      where: {
        id: {
          in: mockTest.questionIds,
        },
      },
      include: {
        options: {
          select: {
            id: true,
            text: true,
            order: true,
          },
        },
      },
    });

    return NextResponse.json({
      ...mockTest,
      questions,
    });
  } catch (error) {
    console.error("Error fetching mock test:", error);
    return NextResponse.json(
      { error: "Failed to fetch mock test" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const mockTest = await prisma.mockTest.findUnique({
      where: { id: params.id },
    });

    if (!mockTest) {
      return NextResponse.json(
        { error: "Mock test not found" },
        { status: 404 }
      );
    }

    await prisma.mockTest.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting mock test:", error);
    return NextResponse.json(
      { error: "Failed to delete mock test" },
      { status: 500 }
    );
  }
}
