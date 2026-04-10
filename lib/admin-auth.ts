import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

/**
 * Check if user is authenticated and is an admin
 * This is the SINGLE SOURCE OF TRUTH for admin authentication
 */
export async function requireAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/login");
  }

  // Check AdminUser table for role verification
  const adminUser = await prisma.adminUser.findUnique({
    where: { email: session.user.email },
  });

  if (!adminUser || adminUser.role !== "ADMIN") {
    redirect("/"); // Redirect to home if not admin
  }

  return {
    session,
    user: session.user,
    adminUser,
  };
}

/**
 * Check admin authentication for API routes (returns JSON instead of redirect)
 */
export async function requireAdminAPI() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return {
      error: { error: "Unauthorized - Please sign in" },
      status: 401,
    };
  }

  // Check AdminUser table for role verification
  const adminUser = await prisma.adminUser.findUnique({
    where: { email: session.user.email },
  });

  if (!adminUser || adminUser.role !== "ADMIN") {
    return {
      error: { error: "Forbidden - Admin access required" },
      status: 403,
    };
  }

  return {
    session,
    user: session.user,
    adminUser,
  };
}

/**
 * Get current admin user (non-blocking, returns null if not admin)
 */
export async function getCurrentAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return null;
  }

  const adminUser = await prisma.adminUser.findUnique({
    where: { email: session.user.email },
  });

  return adminUser && adminUser.role === "ADMIN" ? { session, adminUser } : null;
}

