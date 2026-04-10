import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const topicUpdateSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  slug: z.string().min(1, "Slug is required").optional(),
  description: z.string().optional(),
  order: z.number().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const topic = await prisma.topic.findUnique({
      where: { id },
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
    });

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(topic);
  } catch (error) {
    console.error("Error fetching topic:", error);
    return NextResponse.json(
      { error: "Failed to fetch topic" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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
    const validatedData = topicUpdateSchema.parse(body);

    // Check if topic exists
    const existingTopic = await prisma.topic.findUnique({
      where: { id },
    });

    if (!existingTopic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      );
    }

    // Check if slug already exists within the certification (if updating slug)
    if (validatedData.slug && validatedData.slug !== existingTopic.slug) {
      const slugExists = await prisma.topic.findFirst({
        where: {
          certificationId: existingTopic.certificationId,
          slug: validatedData.slug,
          NOT: { id },
        },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: "Topic with this slug already exists in this certification" },
          { status: 400 }
        );
      }
    }

    // Update topic
    const topic = await prisma.topic.update({
      where: { id },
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

    return NextResponse.json(topic);
  } catch (error: any) {
    console.error("Error updating topic:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to update topic" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Check if topic exists
    const existingTopic = await prisma.topic.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            questions: true,
            concepts: true,
          },
        },
      },
    });

    if (!existingTopic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      );
    }

    // Check if topic has dependencies
    if (existingTopic._count.questions > 0) {
      return NextResponse.json(
        { error: "Cannot delete topic with existing questions" },
        { status: 400 }
      );
    }

    // Delete topic (cascade will handle concepts)
    await prisma.topic.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Topic deleted successfully" });
  } catch (error) {
    console.error("Error deleting topic:", error);
    return NextResponse.json(
      { error: "Failed to delete topic" },
      { status: 500 }
    );
  }
}