"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";

export async function deleteConcept(id: string) {
    await requireAdmin();
    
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
    await requireAdmin();
    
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

export async function createBulkConcepts(
    topicId: string,
    concepts: Array<{ name: string; description: string; difficulty: string }>
) {
    await requireAdmin();

    try {
        // Create all concepts in a transaction
        await prisma.$transaction(
            concepts.map((concept) => {
                const slug = concept.name
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)+/g, "");
                
                return prisma.concept.create({
                    data: {
                        name: concept.name,
                        slug,
                        description: concept.description || null,
                        difficulty: concept.difficulty,
                        topicId,
                    },
                });
            })
        );

        revalidatePath("/admin/concepts");
        return { success: true };
    } catch (error) {
        console.error("Error creating bulk concepts:", error);
        return { success: false, error: "Failed to create concepts" };
    }
}
