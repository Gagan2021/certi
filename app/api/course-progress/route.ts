import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Mark content as completed
export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { certificationId, topicId, conceptId, blogId } = body;

        if (!certificationId || !topicId) {
            return NextResponse.json(
                { error: "certificationId and topicId are required" },
                { status: 400 }
            );
        }

        // Upsert progress - mark as completed and update last accessed time
        const progress = await prisma.courseProgress.upsert({
            where: {
                userId_certificationId_topicId_conceptId: {
                    userId: session.user.id,
                    certificationId,
                    topicId,
                    conceptId: conceptId || null,
                },
            },
            update: {
                isCompleted: true,
                completedAt: new Date(),
                lastAccessedAt: new Date(),
            },
            create: {
                userId: session.user.id,
                certificationId,
                topicId,
                conceptId: conceptId || null,
                blogId: blogId || null,
                isCompleted: true,
                completedAt: new Date(),
                lastAccessedAt: new Date(),
            },
        });

        return NextResponse.json({ success: true, progress });
    } catch (error) {
        console.error("Error marking progress:", error);
        return NextResponse.json(
            { error: "Failed to mark progress" },
            { status: 500 }
        );
    }
}

// Get user progress for a certification
export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const certificationId = searchParams.get("certificationId");

        if (!certificationId) {
            return NextResponse.json(
                { error: "certificationId is required" },
                { status: 400 }
            );
        }

        const progress = await prisma.courseProgress.findMany({
            where: {
                userId: session.user.id,
                certificationId,
            },
        });

        return NextResponse.json({ progress });
    } catch (error) {
        console.error("Error fetching progress:", error);
        return NextResponse.json(
            { error: "Failed to fetch progress" },
            { status: 500 }
        );
    }
}
