import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAPI } from "@/lib/admin-auth";
import { z } from "zod";

const blogUpdateSchema = z.object({
  title: z.string().min(1, "Title is required").optional(),
  slug: z.string().min(1, "Slug is required").optional(),
  description: z.string().optional().nullable(),
  content: z.string().min(1, "Content is required").optional(),
  bannerImage: z.string().optional().nullable(),
  certificationId: z.string().min(1, "Certification is required").optional(),
  status: z.enum(["draft", "published"]).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const blog = await prisma.blog.findUnique({
      where: { id },
      include: {
        certification: true,
      },
    });

    if (!blog) {
      return NextResponse.json(
        { error: "Blog not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(blog);
  } catch (error) {
    console.error("Error fetching blog:", error);
    return NextResponse.json(
      { error: "Failed to fetch blog" },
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
    const authResult = await requireAdminAPI();
    if ('error' in authResult) {
      return NextResponse.json(authResult.error, { status: authResult.status });
    }

    const body = await request.json();
    const validatedData = blogUpdateSchema.parse(body);

    // Check if blog exists
    const existingBlog = await prisma.blog.findUnique({
      where: { id },
    });

    if (!existingBlog) {
      return NextResponse.json(
        { error: "Blog not found" },
        { status: 404 }
      );
    }

    // Check if slug already exists (if updating slug)
    if (validatedData.slug && validatedData.slug !== existingBlog.slug) {
      const slugExists = await prisma.blog.findUnique({
        where: { slug: validatedData.slug },
      });

      if (slugExists) {
        return NextResponse.json(
          { error: "Blog with this slug already exists" },
          { status: 400 }
        );
      }
    }

    // Check if category exists (if updating category)
    if (validatedData.certificationId) {
      const certification = await prisma.certification.findUnique({
        where: { id: validatedData.certificationId },
      });

      if (!certification) {
        return NextResponse.json(
          { error: "Certification not found" },
          { status: 404 }
        );
      }
    }

    // Update blog
    const updateData: any = {};
    if (validatedData.title !== undefined) updateData.title = validatedData.title;
    if (validatedData.slug !== undefined) updateData.slug = validatedData.slug;
    if (validatedData.description !== undefined) updateData.description = validatedData.description;
    if (validatedData.content !== undefined) updateData.content = validatedData.content;
    if (validatedData.bannerImage !== undefined) updateData.bannerImage = validatedData.bannerImage;
    if (validatedData.certificationId !== undefined) updateData.certificationId = validatedData.certificationId;
    if (validatedData.status !== undefined) updateData.status = validatedData.status;

    const blog = await prisma.blog.update({
      where: { id },
      data: updateData,
      include: {
        certification: true,
      },
    });

    return NextResponse.json(blog);
  } catch (error: any) {
    console.error("Error updating blog:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to update blog" },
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
    const authResult = await requireAdminAPI();
    if ('error' in authResult) {
      return NextResponse.json(authResult.error, { status: authResult.status });
    }

    // Check if blog exists
    const existingBlog = await prisma.blog.findUnique({
      where: { id },
    });

    if (!existingBlog) {
      return NextResponse.json(
        { error: "Blog not found" },
        { status: 404 }
      );
    }

    // Delete blog
    await prisma.blog.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Blog deleted successfully" });
  } catch (error) {
    console.error("Error deleting blog:", error);
    return NextResponse.json(
      { error: "Failed to delete blog" },
      { status: 500 }
    );
  }
}