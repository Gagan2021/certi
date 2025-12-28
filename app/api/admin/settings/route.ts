import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Fetch current settings (AI + System)
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const adminUser = await prisma.adminUser.findUnique({
            where: { email: session.user.email },
        });

        // Allow access if user is in DB OR if matches the env ADMIN_EMAIL
        const isEnvAdmin = process.env.ADMIN_EMAIL && session.user.email === process.env.ADMIN_EMAIL;

        if (!adminUser && !isEnvAdmin) {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        // Fetch all settings
        const dbSettings = await prisma.setting.findMany();
        const settingMap = new Map(dbSettings.map(s => [s.key, s.value]));

        const getSetting = (key: string, envVar: string | undefined, defaultVal: string) => {
            return settingMap.get(key) || envVar || defaultVal;
        };

        const settings = {
            aiSettings: {
                mock: {
                    provider: getSetting("ai_mock_provider", process.env.AI_MOCK_GENERATION_PROVIDER, "anthropic"),
                    model: getSetting("ai_mock_model", process.env.AI_MOCK_GENERATION_MODEL, "claude-4-sonnet"),
                },
                blog: {
                    provider: getSetting("ai_blog_provider", process.env.AI_BLOG_GENERATION_PROVIDER, "anthropic"),
                    model: getSetting("ai_blog_model", process.env.AI_BLOG_GENERATION_MODEL, "claude-4-sonnet"),
                },
                question: {
                    provider: getSetting("ai_question_provider", process.env.AI_QUESTION_GENERATION_PROVIDER, "anthropic"),
                    model: getSetting("ai_question_model", process.env.AI_QUESTION_GENERATION_MODEL, "claude-4-sonnet"),
                },
                topic: {
                    provider: getSetting("ai_topic_provider", process.env.AI_TOPIC_GENERATION_PROVIDER, "anthropic"),
                    model: getSetting("ai_topic_model", process.env.AI_TOPIC_GENERATION_MODEL, "claude-4-sonnet"),
                },
                verification: {
                    provider: getSetting("ai_verification_provider", process.env.AI_VERIFICATION_PROVIDER, "xai"),
                    model: getSetting("ai_verification_model", process.env.AI_VERIFICATION_MODEL, "grok-beta"),
                },
            },
            systemSettings: {
                maintenanceMode: settingMap.get("system_maintenance_mode") === "true",
                publicRegistration: settingMap.get("system_public_registration") === "true"
            }
        };

        return NextResponse.json(settings);
    } catch (error) {
        console.error("Error fetching settings:", error);
        return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
    }
}

// POST: Save settings (AI + System)
export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user?.email) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const adminUser = await prisma.adminUser.findUnique({
            where: { email: session.user.email },
        });

        const isEnvAdmin = process.env.ADMIN_EMAIL && session.user.email === process.env.ADMIN_EMAIL;

        if (!adminUser && !isEnvAdmin) {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        const body = await request.json();
        const { aiSettings, systemSettings } = body;

        // Save AI Settings
        if (aiSettings) {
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
        }

        // Save System Settings
        if (systemSettings) {
            if (typeof systemSettings.maintenanceMode !== 'undefined') {
                await prisma.setting.upsert({
                    where: { key: "system_maintenance_mode" },
                    update: { value: String(systemSettings.maintenanceMode) },
                    create: { key: "system_maintenance_mode", value: String(systemSettings.maintenanceMode) },
                });
            }

            if (typeof systemSettings.publicRegistration !== 'undefined') {
                await prisma.setting.upsert({
                    where: { key: "system_public_registration" },
                    update: { value: String(systemSettings.publicRegistration) },
                    create: { key: "system_public_registration", value: String(systemSettings.publicRegistration) },
                });
            }
        }

        return NextResponse.json({ success: true, message: "Settings saved successfully" });
    } catch (error) {
        console.error("Error saving settings:", error);
        return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
    }
}
