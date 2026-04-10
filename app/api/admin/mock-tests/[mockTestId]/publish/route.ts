import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAPI } from "@/lib/admin-auth";

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ mockTestId: string }> }
) {
    try {
        const { mockTestId } = await params;
        const authResult = await requireAdminAPI();
        if ('error' in authResult) {
            return NextResponse.json(authResult.error, { status: authResult.status });
        }

        const { isPublished } = await req.json();

        const mockTest = await prisma.mockTest.update({
            where: { id: mockTestId },
            data: { isPublished }
        });

        return NextResponse.json({ success: true, mockTest });
    } catch (error) {
        console.error("Error publishing mock test:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
