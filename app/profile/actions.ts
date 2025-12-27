"use server";

import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

export async function updateUserProfile(formData: FormData) {
  const session = await requireAuth("/profile");

  const username = formData.get("username") as string;
  const name = formData.get("name") as string;
  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmNewPassword = formData.get("confirmNewPassword") as string;

  try {
    // Validate username
    if (!username || username.length < 3 || username.length > 30) {
      return { success: false, error: "Username must be 3-30 characters" };
    }

    // Check username uniqueness
    const existingUser = await prisma.user.findFirst({
      where: {
        username,
        NOT: { id: session.user.id },
      },
    });

    if (existingUser) {
      return { success: false, error: "Username already taken" };
    }

    // Handle password update
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    });

    let passwordHash = user?.passwordHash;

    if (newPassword) {
      // If user has existing password, verify current password
      if (user?.passwordHash && currentPassword) {
        const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isValid) {
          return { success: false, error: "Current password is incorrect" };
        }
      }

      // Validate new password
      if (newPassword.length < 8) {
        return { success: false, error: "Password must be at least 8 characters" };
      }

      if (newPassword !== confirmNewPassword) {
        return { success: false, error: "Passwords do not match" };
      }

      // Hash new password
      passwordHash = await bcrypt.hash(newPassword, 10);
    }

    // Update user
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        username,
        name: name || null,
        ...(passwordHash && { passwordHash }),
      },
    });

    revalidatePath("/profile");
    return { success: true, message: "Profile updated successfully!" };
  } catch (error: any) {
    console.error("Error updating profile:", error);
    return { success: false, error: error.message || "Failed to update profile" };
  }
}

export async function setPassword(formData: FormData) {
  const session = await requireAuth("/profile");

  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  try {
    // Validate password
    if (!newPassword || newPassword.length < 8) {
      return { success: false, error: "Password must be at least 8 characters" };
    }

    if (newPassword !== confirmPassword) {
      return { success: false, error: "Passwords do not match" };
    }

    // Check if user already has password
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    });

    if (user?.passwordHash) {
      return { success: false, error: "Password already set. Use update password instead." };
    }

    // Hash and save password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: session.user.id },
      data: { passwordHash },
    });

    revalidatePath("/profile");
    return { success: true, message: "Password set successfully!" };
  } catch (error: any) {
    console.error("Error setting password:", error);
    return { success: false, error: error.message || "Failed to set password" };
  }
}

