import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Fetch current AI settings
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Check admin
        const adminUser = await prisma.adminUser.findUnique({
            where: { email: session.user.email },
        });

        if (!adminUser) {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        // Fetch settings from database or return defaults from env
        // For now, we'll use a simple key-value store approach
        // In production, you might want a dedicated Settings table

        const settings = {
            aiSettings: {
                mock: {
                    provider: process.env.AI_MOCK_GENERATION_PROVIDER || "openai",
                    model: process.env.AI_MOCK_GENERATION_MODEL || "gpt-4o-mini",
                },
                blog: {
                    provider: process.env.AI_BLOG_GENERATION_PROVIDER || "openai",
                    model: process.env.AI_BLOG_GENERATION_MODEL || "gpt-4o",
                },
                question: {
                    provider: process.env.AI_QUESTION_GENERATION_PROVIDER || "openai",
                    model: process.env.AI_QUESTION_GENERATION_MODEL || "gpt-4o-mini",
                },
                topic: {
                    provider: process.env.AI_TOPIC_GENERATION_PROVIDER || "openai",
                    model: process.env.AI_TOPIC_GENERATION_MODEL || "gpt-4o-mini",
                },
            }
        };

        return NextResponse.json(settings);
    } catch (error) {
        console.error("Error fetching settings:", error);
        return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
    }
}

// POST: Save AI settings
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Check admin
        const adminUser = await prisma.adminUser.findUnique({
            where: { email: session.user.email },
        });

        if (!adminUser) {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const body = await request.json();
        const { aiSettings } = body;

        // In a real implementation, you would:
        // 1. Store these in a Settings table in DB
        // 2. Or update a JSON config file
        // 3. Or use a key-value store

        // For now, we'll store in a simple Settings table
        // First, let's create/update settings records

        for (const [taskId, config] of Object.entries(aiSettings)) {
            const { provider, model } = config as { provider: string; model: string };

            await prisma.setting.upsert({
                where: { key: `ai_${taskId}_provider` },
                update: { value: provider },
                create: { key: `ai_${taskId}_provider`, value: provider },
            });

            await prisma.setting.upsert({
                where: { key: `ai_${taskId}_model` },
                update: { value: model },
                create: { key: `ai_${taskId}_model`, value: model },
            });
        }

        return NextResponse.json({ success: true, message: "Settings saved successfully" });
    } catch (error) {
        console.error("Error saving settings:", error);
        return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
    }
}
