"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function deleteConcept(id: string) {
    try {
        await prisma.concept.delete({
            where: { id },
        });
        revalidatePath("/admin/concepts");
        return { success: true };
    } catch (error) {
        console.error("Error deleting concept:", error);
        return { success: false, error: "Failed to delete concept" };
    }
}

export async function createConcept(data: any) {
    try {
        await prisma.concept.create({
            data: {
                name: data.name,
                slug: data.slug,
                description: data.description,
                difficulty: data.difficulty,
                topicId: data.topicId,
            },
        });
        revalidatePath("/admin/concepts");
        return { success: true };
    } catch (error) {
        console.error("Error creating concept:", error);
        throw error;
    }
}
