import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin role
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const adminUser = await prisma.adminUser.findUnique({
      where: { email: session.user.email || "" },
    });

    if (!adminUser || adminUser.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    // Build where clause for search
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { username: { contains: search, mode: "insensitive" } },
      ];
    }

    // Build order by clause
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          username: true,
          image: true,
          xp: true,
          level: true,
          currentStreak: true,
          longestStreak: true,
          lastActiveDate: true,
          createdAt: true,
          _count: {
            select: {
              attempts: true,
              certifications: true,
            },
          },
        },
        orderBy,
        take: limit,
        skip: offset,
      }),
      prisma.user.count({ where }),
    ]);

    // Get additional stats for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        const [completedAttempts, avgScore, totalTimeSpent] = await Promise.all([
          prisma.attempt.count({
            where: { userId: user.id, isCompleted: true },
          }),
          prisma.attempt.aggregate({
            where: { userId: user.id, isCompleted: true },
            _avg: { score: true },
          }),
          prisma.attempt.aggregate({
            where: { userId: user.id, isCompleted: true, timeTaken: { not: null } },
            _sum: { timeTaken: true },
          }),
        ]);

        return {
          ...user,
          stats: {
            completedAttempts,
            averageScore: Math.round((avgScore._avg.score || 0) * 100) / 100,
            totalTimeSpent: Math.round(((totalTimeSpent._sum.timeTaken || 0) / 3600) * 10) / 10, // in hours
          },
        };
      })
    );

    return NextResponse.json({
      users: usersWithStats,
      total,
      hasMore: offset + limit < total,
      pagination: {
        limit,
        offset,
        totalPages: Math.ceil(total / limit),
        currentPage: Math.floor(offset / limit) + 1,
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}