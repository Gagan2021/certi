"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { slugify } from "@/lib/utils";
import { requireAdmin } from "@/lib/admin-auth";

export async function createCertification(formData: FormData) {
  await requireAdmin();

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const provider = formData.get("provider") as string;
  const isFree = formData.get("isFree") === "true";
  const price = formData.get("price") ? parseFloat(formData.get("price") as string) : null;
  const imageUrl = formData.get("imageUrl") as string;
  const isPublic = formData.get("isPublic") === "true";

  try {
    await prisma.certification.create({
      data: {
        name,
        slug: slugify(name),
        description,
        provider,
        isFree,
        price,
        imageUrl: imageUrl || null,
        isPublic,
      },
    });

    revalidatePath("/admin/certifications");
    return { success: true };
  } catch (error) {
    console.error("Error creating certification:", error);
    return { success: false, error: "Failed to create certification" };
  }
}

export async function updateCertification(id: string, formData: FormData) {
  await requireAdmin();

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const provider = formData.get("provider") as string;
  const isFree = formData.get("isFree") === "true";
  const price = formData.get("price") ? parseFloat(formData.get("price") as string) : null;
  const imageUrl = formData.get("imageUrl") as string;
  const isPublic = formData.get("isPublic") === "true";

  try {
    await prisma.certification.update({
      where: { id },
      data: {
        name,
        slug: slugify(name),
        description,
        provider,
        isFree,
        price,
        imageUrl: imageUrl || null,
        isPublic,
      },
    });

    revalidatePath("/admin/certifications");
    return { success: true };
  } catch (error) {
    console.error("Error updating certification:", error);
    return { success: false, error: "Failed to update certification" };
  }
}

export async function deleteCertification(id: string) {
  await requireAdmin();

  try {
    await prisma.certification.delete({
      where: { id },
    });

    revalidatePath("/admin/certifications");
    return { success: true };
  } catch (error) {
    console.error("Error deleting certification:", error);
    return { success: false, error: "Failed to delete certification" };
  }
}

export async function toggleCertificationVisibility(id: string, isPublic: boolean) {
  await requireAdmin();

  try {
    await prisma.certification.update({
      where: { id },
      data: { isPublic },
    });

    revalidatePath("/admin/certifications");
    return { success: true };
  } catch (error) {
    console.error("Error toggling visibility:", error);
    return { success: false };
  }
}

