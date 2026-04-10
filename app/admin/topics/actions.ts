"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/utils";
import { requireAdmin } from "@/lib/admin-auth";

export async function createTopic(formData: FormData) {
  await requireAdmin();

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const certificationId = formData.get("certificationId") as string;

  try {
    // Get max order for this certification
    const maxOrder = await prisma.topic.findFirst({
      where: { certificationId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    await prisma.topic.create({
      data: {
        name,
        slug: slugify(name),
        description,
        certificationId,
        order: (maxOrder?.order || 0) + 1,
      },
    });

    revalidatePath("/admin/topics");
    return { success: true };
  } catch (error) {
    console.error("Error creating topic:", error);
    return { success: false, error: "Failed to create topic" };
  }
}

export async function updateTopic(id: string, formData: FormData) {
  await requireAdmin();

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;

  try {
    await prisma.topic.update({
      where: { id },
      data: {
        name,
        slug: slugify(name),
        description,
      },
    });

    revalidatePath("/admin/topics");
    return { success: true };
  } catch (error) {
    console.error("Error updating topic:", error);
    return { success: false, error: "Failed to update topic" };
  }
}

export async function deleteTopic(id: string) {
  await requireAdmin();

  try {
    await prisma.topic.delete({
      where: { id },
    });

    revalidatePath("/admin/topics");
    return { success: true };
  } catch (error) {
    console.error("Error deleting topic:", error);
    return { success: false, error: "Failed to delete topic" };
  }
}

export async function reorderTopic(id: string, direction: "up" | "down") {
  await requireAdmin();

  try {
    const topic = await prisma.topic.findUnique({
      where: { id },
      select: { order: true, certificationId: true },
    });

    if (!topic) return { success: false };

    const topics = await prisma.topic.findMany({
      where: { certificationId: topic.certificationId },
      orderBy: { order: "asc" },
    });

    const currentIndex = topics.findIndex((t) => t.id === id);
    if (currentIndex === -1) return { success: false };

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= topics.length) return { success: false };

    const targetTopic = topics[newIndex];

    // Swap orders
    await prisma.$transaction([
      prisma.topic.update({
        where: { id },
        data: { order: targetTopic.order },
      }),
      prisma.topic.update({
        where: { id: targetTopic.id },
        data: { order: topic.order },
      }),
    ]);

    revalidatePath("/admin/topics");
    return { success: true };
  } catch (error) {
    console.error("Error reordering topic:", error);
    return { success: false };
  }
}

export async function createBulkTopics(
  certificationId: string,
  topics: Array<{ name: string; description: string }>
) {
  await requireAdmin();

  try {
    // Get max order for this certification
    const maxOrder = await prisma.topic.findFirst({
      where: { certificationId },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    let currentOrder = (maxOrder?.order || 0) + 1;

    // Create all topics in a transaction
    await prisma.$transaction(
      topics.map((topic) => {
        const topicData = {
          name: topic.name,
          slug: slugify(topic.name),
          description: topic.description || null,
          certificationId,
          order: currentOrder++,
        };
        return prisma.topic.create({ data: topicData });
      })
    );

    revalidatePath("/admin/topics");
    return { success: true };
  } catch (error) {
    console.error("Error creating bulk topics:", error);
    return { success: false, error: "Failed to create topics" };
  }
}

