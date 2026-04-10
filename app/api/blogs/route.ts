import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAPI } from "@/lib/admin-auth";
import { z } from "zod";

const blogSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional().nullable(),
  content: z.string().min(1, "Content is required"),
  bannerImage: z.string().optional().nullable(),
  certificationId: z.string().min(1, "Certification is required"),
  status: z.enum(["draft", "published"]).default("published"),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");
    const status = searchParams.get("status") || "published";
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");
    const search = searchParams.get("search");

    const where: any = { status };
    
    if (categoryId) {
      where.categoryId = categoryId;
    }
    
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { content: { contains: search, mode: "insensitive" } },
      ];
    }

    const [blogs, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        include: {
          category: true,
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.blog.count({ where }),
    ]);

    return NextResponse.json({
      blogs,
      total,
      hasMore: offset + limit < total,
    });
  } catch (error) {
    console.error("Error fetching blogs:", error);
    return NextResponse.json(
      { error: "Failed to fetch blogs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication and admin role
    const authResult = await requireAdminAPI();
    if ('error' in authResult) {
      return NextResponse.json(authResult.error, { status: authResult.status });
    }

    const body = await request.json();
    const validatedData = blogSchema.parse(body);

    // Check if slug already exists
    const existingBlog = await prisma.blog.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingBlog) {
      return NextResponse.json(
        { error: "Blog with this slug already exists" },
        { status: 400 }
      );
    }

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

    // Create blog
    const blog = await prisma.blog.create({
      data: {
        title: validatedData.title,
        slug: validatedData.slug,
        description: validatedData.description || null,
        content: validatedData.content,
        bannerImage: validatedData.bannerImage || null,
        certificationId: validatedData.certificationId,
        status: validatedData.status,
      },
      include: {
        certification: true,
      },
    });

    return NextResponse.json(blog, { status: 201 });
  } catch (error: any) {
    console.error("Error creating blog:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to create blog" },
      { status: 500 }
    );
  }
}