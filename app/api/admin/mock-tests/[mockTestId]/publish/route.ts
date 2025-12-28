import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PATCH(
    req: NextRequest,
    { params }: { params: { mockTestId: string } }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { isPublished } = await req.json();

        const mockTest = await prisma.mockTest.update({
            where: { id: params.mockTestId },
            data: { isPublished }
        });

        return NextResponse.json({ success: true, mockTest });
    } catch (error) {
        console.error("Error publishing mock test:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
