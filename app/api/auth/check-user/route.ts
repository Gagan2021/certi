import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Check in both User and AdminUser tables
    const [user, adminUser] = await Promise.all([
      prisma.user.findUnique({
        where: { email },
      }),
      prisma.adminUser.findUnique({
        where: { email },
      }),
    ]);

    return NextResponse.json({
      exists: !!(user || adminUser),
    });
  } catch (error) {
    console.error("Error checking user:", error);
    return NextResponse.json(
      { error: "Failed to check user" },
      { status: 500 }
    );
  }
}

