import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const conceptSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  topicId: z.string().min(1, "Topic ID is required"),
  description: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  weight: z.number().min(0.1).max(10).default(1.0),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const topicId = searchParams.get("topicId");
    const difficulty = searchParams.get("difficulty");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    const where: any = {};
    
    if (topicId) {
      where.topicId = topicId;
    }
    
    if (difficulty) {
      where.difficulty = difficulty;
    }

    const [concepts, total] = await Promise.all([
      prisma.concept.findMany({
        where,
        include: {
          topic: {
            include: {
              certification: true,
            },
          },
          _count: {
            select: {
              questions: true,
            },
          },
        },
        orderBy: { name: "asc" },
        take: limit,
        skip: offset,
      }),
      prisma.concept.count({ where }),
    ]);

    return NextResponse.json({
      concepts,
      total,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error("Error fetching concepts:", error);
    return NextResponse.json(
      { error: "Failed to fetch concepts" },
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
    const validatedData = conceptSchema.parse(body);

    // Check if topic exists
    const topic = await prisma.topic.findUnique({
      where: { id: validatedData.topicId },
    });

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      );
    }

    // Check if slug already exists within the topic
    const existingConcept = await prisma.concept.findFirst({
      where: {
        topicId: validatedData.topicId,
        slug: validatedData.slug,
      },
    });

    if (existingConcept) {
      return NextResponse.json(
        { error: "Concept with this slug already exists in this topic" },
        { status: 400 }
      );
    }

    // Create concept
    const concept = await prisma.concept.create({
      data: validatedData,
      include: {
        topic: {
          include: {
            certification: true,
          },
        },
        _count: {
          select: {
            questions: true,
          },
        },
      },
    });

    return NextResponse.json(concept, { status: 201 });
  } catch (error: any) {
    console.error("Error creating concept:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to create concept" },
      { status: 500 }
    );
  }
}