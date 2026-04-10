import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireAdminAPI } from "@/lib/admin-auth";

// GET: Search users or list admins
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAdminAPI();
    if ('error' in authResult) {
      return NextResponse.json(authResult.error, { status: authResult.status });
    }
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query");
    const type = searchParams.get("type"); // "admins" or "search"

    if (type === "admins") {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true, name: true, email: true, image: true, role: true }
      });
      return NextResponse.json({ users: admins });
    }

    if (query) {
      const users = await prisma.user.findMany({
        where: {
          OR: [
            { email: { contains: query, mode: "insensitive" } },
            { name: { contains: query, mode: "insensitive" } }
          ]
        },
        take: 10,
        select: { id: true, name: true, email: true, image: true, role: true }
      });
      return NextResponse.json({ users });
    }

    return NextResponse.json({ users: [] });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

// POST: Toggle Admin Role
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAdminAPI();
    if ('error' in authResult) {
      return NextResponse.json(authResult.error, { status: authResult.status });
    }
    const { user } = authResult;
    // Security: Only allow the main Super Admin (from env) to promote/demote others if strict mode needed.
    // For now, any admin can promote.

    const body = await request.json();
    const { userId, action } = body; // action: "promote" or "demote"

    if (!userId || !action) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Prevent self-demotion
    if (action === "demote" && userId === user.id) {
      return NextResponse.json({ error: "Cannot remove your own admin access" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser || !targetUser.email) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (action === "promote") {
      // 1. Update User Role
      await prisma.user.update({
        where: { id: userId },
        data: { role: "ADMIN" }
      });

      // 2. Add to AdminUser table (for profile persistence/logic checks)
      await prisma.adminUser.upsert({
        where: { email: targetUser.email },
        update: { role: "ADMIN", name: targetUser.name, image: targetUser.image },
        create: {
          email: targetUser.email,
          role: "ADMIN",
          name: targetUser.name,
          image: targetUser.image
        }
      });
    } else if (action === "demote") {
      // Check if target matches ENV Super Admin - cannot demote
      if (process.env.ADMIN_EMAIL && targetUser.email === process.env.ADMIN_EMAIL) {
        return NextResponse.json({ error: "Cannot demote the Super Admin" }, { status: 403 });
      }

      // 1. Update User Role
      await prisma.user.update({
        where: { id: userId },
        data: { role: "USER" }
      });

      // 2. Remove from or Access-Control in AdminUser table
      // We'll update the role to USER in AdminUser table instead of deleting to preserve history if wanted, 
      // or we could delete. The Auth logic checks role field.
      await prisma.adminUser.updateMany({
        where: { email: targetUser.email },
        data: { role: "USER" }
      });
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Error updating user role:", error);
    return NextResponse.json({ error: "Failed to update role" }, { status: 500 });
  }
}