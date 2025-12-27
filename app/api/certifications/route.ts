import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const certificationSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional(),
  icon: z.string().optional(),
  provider: z.string().optional(),
  isFree: z.boolean().default(false),
  price: z.number().optional(),
  imageUrl: z.string().optional(),
  isPublic: z.boolean().default(true),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includePrivate = searchParams.get("includePrivate") === "true";
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    const where = includePrivate ? {} : { isPublic: true };

    const [certifications, total] = await Promise.all([
      prisma.certification.findMany({
        where,
        include: {
          topics: {
            orderBy: { order: "asc" },
            include: {
              concepts: true,
            },
          },
          _count: {
            select: {
              questions: true,
              users: true,
              mockTests: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.certification.count({ where }),
    ]);

    return NextResponse.json({
      certifications,
      total,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error("Error fetching certifications:", error);
    return NextResponse.json(
      { error: "Failed to fetch certifications" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json();

    // Validate input
    const validatedData = certificationSchema.parse(body);

    // Check if slug already exists
    const existingCert = await prisma.certification.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingCert) {
      return NextResponse.json(
        { error: "Certification with this slug already exists" },
        { status: 400 }
      );
    }

    // Create certification
    const certification = await prisma.certification.create({
      data: validatedData,
      include: {
        topics: {
          orderBy: { order: "asc" },
        },
        _count: {
          select: {
            questions: true,
            users: true,
          },
        },
      },
    });

    return NextResponse.json(certification, { status: 201 });
  } catch (error: any) {
    console.error("Error creating certification:", error);

    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create certification" },
      { status: 500 }
    );
  }
}