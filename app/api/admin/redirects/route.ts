import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;


export async function GET() {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const rules = await prisma.redirectRule.findMany({
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(rules);
}

export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { sourcePath, destinationUrl, isActive } = body;

    if (!sourcePath || !destinationUrl) {
        return new NextResponse("Missing fields", { status: 400 });
    }

    try {
        const rule = await prisma.redirectRule.create({
            data: {
                sourcePath,
                destinationUrl,
                isActive: isActive ?? true,
            },
        });
        return NextResponse.json(rule);
    } catch (error) {
        console.error("Failed to create redirect rule:", error);
        return new NextResponse("Error creating redirect. Path might already exist or DB error.", { status: 500 });
    }
}

export async function DELETE(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) return new NextResponse("ID required", { status: 400 });

    await prisma.redirectRule.delete({
        where: { id },
    });

    return NextResponse.json({ success: true });
}
