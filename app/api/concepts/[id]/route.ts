import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const conceptUpdateSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  slug: z.string().min(1, "Slug is required").optional(),
  description: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  weight: z.number().min(0.1).max(10).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const concept = await prisma.concept.findUnique({
      where: { id },
      include: {
        topic: {
          include: {
            certification: true,
          },
        },
        questions: {
          include: {
            question: {
              select: {
                id: true,
                question: true,
                difficulty: true,
              },
            },
          },
        },
        weakConceptStats: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
              },
            },
          },
          orderBy: { confusionCount: "desc" },
          take: 10,
        },
        _count: {
          select: {
            questions: true,
            weakConceptStats: true,
          },
        },
      },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(concept);
  } catch (error) {
    console.error("Error fetching concept:", error);
    return NextResponse.json(
      { error: "Failed to fetch concept" },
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
    const validatedData = conceptUpdateSchema.parse(body);

    // Check if concept exists
    const existingConcept = await prisma.concept.findUnique({
      where: { id },
    });

    if (!existingConcept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      );
    }

    // Check if slug already exists within the topic (if updating slug)
    if (validatedData.slug && validatedData.slug !== existingConcept.slug) {
      const slugExists = await prisma.concept.findFirst({
        where: {
          topicId: existingConcept.topicId,
          slug: validatedData.slug,
          NOT: { id },
        },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: "Concept with this slug already exists in this topic" },
          { status: 400 }
        );
      }
    }

    // Update concept
    const concept = await prisma.concept.update({
      where: { id },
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

    return NextResponse.json(concept);
  } catch (error: any) {
    console.error("Error updating concept:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to update concept" },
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

    // Check if concept exists
    const existingConcept = await prisma.concept.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            questions: true,
            weakConceptStats: true,
          },
        },
      },
    });

    if (!existingConcept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      );
    }

    // Check if concept has dependencies
    if (existingConcept._count.questions > 0) {
      return NextResponse.json(
        { error: "Cannot delete concept with existing questions" },
        { status: 400 }
      );
    }

    // Delete concept (cascade will handle weak concept stats)
    await prisma.concept.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Concept deleted successfully" });
  } catch (error) {
    console.error("Error deleting concept:", error);
    return NextResponse.json(
      { error: "Failed to delete concept" },
      { status: 500 }
    );
  }
}