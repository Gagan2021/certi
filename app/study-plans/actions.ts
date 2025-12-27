"use server";

import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { ensureUserExists } from "@/lib/ensure-user";
import { revalidatePath } from "next/cache";

export async function createStudyPlan(formData: FormData) {
  const session = await requireAuth("/study-plans");

  const certificationId = formData.get("certificationId") as string;
  const examDate = formData.get("examDate") as string;
  const hoursPerDay = parseFloat(formData.get("hoursPerDay") as string);

  try {
    // Ensure user exists in database
    await ensureUserExists(session.user);

    // Simple study plan generation (placeholder - can be enhanced with AI later)
    const examDateObj = new Date(examDate);
    const today = new Date();
    const daysUntilExam = Math.ceil(
      (examDateObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 1000)
    );

    if (daysUntilExam <= 0) {
      return { success: false, error: "Exam date must be in the future" };
    }

    // Get certification topics
    const certification = await prisma.certification.findUnique({
      where: { id: certificationId },
      include: {
        topics: {
          orderBy: { order: "asc" },
        },
      },
    });

    if (!certification) {
      return { success: false, error: "Certification not found" };
    }

    // Generate simple plan
    const totalHours = daysUntilExam * hoursPerDay;
    const topicsPerWeek = Math.ceil(certification.topics.length / Math.ceil(daysUntilExam / 7));
    const mockTestsPerWeek = 1;

    const plan = {
      totalDays: daysUntilExam,
      totalHours,
      topicsPerWeek,
      mockTestsPerWeek,
      weeklySchedule: Array.from({ length: Math.ceil(daysUntilExam / 7) }, (_, i) => ({
        week: i + 1,
        topics: certification.topics.slice(i * topicsPerWeek, (i + 1) * topicsPerWeek).map((t) => t.name),
        mockTest: i % 2 === 0, // Every other week
      })),
    };

    await prisma.studyPlan.create({
      data: {
        userId: session.user.id,
        certificationId,
        examDate: examDateObj,
        hoursPerDay,
        plan: plan as any,
        isActive: true,
      },
    });

    revalidatePath("/study-plans");
    return { success: true };
  } catch (error: any) {
    console.error("Error creating study plan:", error);
    return { success: false, error: error.message || "Failed to create study plan" };
  }
}