import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

/**
 * Check if user is authenticated and is an admin
 */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/login");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/"); // Or a dedicated unauthorized page
  }

  return {
    session,
    user: session.user,
  };
}

/**
 * Get current admin user (non-blocking)
 */
export async function getCurrentAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return null;
  }

  return session.user.role === "ADMIN" ? session.user : null;
}

