import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const certificationUpdateSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  slug: z.string().min(1, "Slug is required").optional(),
  description: z.string().optional(),
  icon: z.string().optional(),
  provider: z.string().optional(),
  isFree: z.boolean().optional(),
  price: z.number().optional(),
  imageUrl: z.string().optional(),
  isPublic: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const certification = await prisma.certification.findUnique({
      where: { id },
      include: {
        topics: {
          orderBy: { order: "asc" },
          include: {
            concepts: {
              orderBy: { name: "asc" },
            },
            _count: {
              select: {
                questions: true,
              },
            },
          },
        },
        _count: {
          select: {
            questions: true,
            users: true,
          },
        },
      },
    });

    if (!certification) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(certification);
  } catch (error) {
    console.error("Error fetching certification:", error);
    return NextResponse.json(
      { error: "Failed to fetch certification" },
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
    const validatedData = certificationUpdateSchema.parse(body);

    // Check if certification exists
    const existingCert = await prisma.certification.findUnique({
      where: { id },
    });

    if (!existingCert) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    // Check if slug already exists (if updating slug)
    if (validatedData.slug && validatedData.slug !== existingCert.slug) {
      const slugExists = await prisma.certification.findUnique({
        where: { slug: validatedData.slug },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: "Certification with this slug already exists" },
          { status: 400 }
        );
      }
    }

    // Update certification
    const certification = await prisma.certification.update({
      where: { id },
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

    return NextResponse.json(certification);
  } catch (error: any) {
    console.error("Error updating certification:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to update certification" },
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

    // Check if certification exists
    const existingCert = await prisma.certification.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            topics: true,
            questions: true,
            users: true,
          },
        },
      },
    });

    if (!existingCert) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    // Check if certification has dependencies
    if (existingCert._count.users > 0) {
      return NextResponse.json(
        { error: "Cannot delete certification with enrolled users" },
        { status: 400 }
      );
    }

    // Delete certification (cascade will handle topics, questions, etc.)
    await prisma.certification.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Certification deleted successfully" });
  } catch (error) {
    console.error("Error deleting certification:", error);
    return NextResponse.json(
      { error: "Failed to delete certification" },
      { status: 500 }
    );
  }
}