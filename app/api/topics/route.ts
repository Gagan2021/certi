import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const topicSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional(),
  certificationId: z.string().min(1, "Certification ID is required"),
  order: z.number().default(0),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const certificationId = searchParams.get("certificationId");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    const where = certificationId ? { certificationId } : {};

    const [topics, total] = await Promise.all([
      prisma.topic.findMany({
        where,
        include: {
          certification: true,
          concepts: {
            orderBy: { name: "asc" },
          },
          _count: {
            select: {
              questions: true,
            },
          },
        },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        take: limit,
        skip: offset,
      }),
      prisma.topic.count({ where }),
    ]);

    return NextResponse.json({
      topics,
      total,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error("Error fetching topics:", error);
    return NextResponse.json(
      { error: "Failed to fetch topics" },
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
    const validatedData = topicSchema.parse(body);

    // Check if certification exists
    const certification = await prisma.certification.findUnique({
      where: { id: validatedData.certificationId },
    });

    if (!certification) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    // Check if slug already exists within the certification
    const existingTopic = await prisma.topic.findFirst({
      where: {
        certificationId: validatedData.certificationId,
        slug: validatedData.slug,
      },
    });

    if (existingTopic) {
      return NextResponse.json(
        { error: "Topic with this slug already exists in this certification" },
        { status: 400 }
      );
    }

    // Get the next order number if not provided
    if (!validatedData.order) {
      const lastTopic = await prisma.topic.findFirst({
        where: { certificationId: validatedData.certificationId },
        orderBy: { order: "desc" },
      });
      validatedData.order = (lastTopic?.order || 0) + 1;
    }

    // Create topic
    const topic = await prisma.topic.create({
      data: validatedData,
      include: {
        certification: true,
        concepts: true,
        _count: {
          select: {
            questions: true,
          },
        },
      },
    });

    return NextResponse.json(topic, { status: 201 });
  } catch (error: any) {
    console.error("Error creating topic:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to create topic" },
      { status: 500 }
    );
  }
}