"use server";

import { prisma } from "@/lib/prisma";
import OpenAI from "openai";
import { revalidatePath } from "next/cache";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const DEFAULT_CATEGORIES = [
  { name: "AWS", slug: "aws" },
  { name: "Kubernetes", slug: "kubernetes" },
  { name: "Docker", slug: "docker" },
  { name: "DevOps", slug: "devops" },
  { name: "Cloud", slug: "cloud" },
  { name: "Programming", slug: "programming" },
  { name: "AI/ML", slug: "ai-ml" },
  { name: "Interview Prep", slug: "interview-prep" },
  { name: "Security", slug: "security" },
];

/**
 * Initialize default blog categories if they don't exist
 */
export async function initializeBlogCategories() {
  try {
    for (const category of DEFAULT_CATEGORIES) {
      await prisma.blogCategory.upsert({
        where: { slug: category.slug },
        update: {},
        create: {
          name: category.name,
          slug: category.slug,
        },
      });
    }
  } catch (error) {
    console.error("Error initializing blog categories:", error);
  }
}

/**
 * Get all blog categories
 */
export async function getBlogCategories() {
  return await prisma.blogCategory.findMany({
    orderBy: { name: "asc" },
  });
}

/**
 * Get blogs by category slug
 */
export async function getBlogsByCategorySlug(categorySlug: string) {
  const category = await prisma.blogCategory.findUnique({
    where: { slug: categorySlug },
    include: {
      blogs: {
        where: { status: "published" },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return category;
}

/**
 * Get blog detail by slug
 */
export async function getBlogDetail(blogSlug: string) {
  return await prisma.blog.findUnique({
    where: { slug: blogSlug },
    include: {
      category: true,
    },
  });
}

import { requireAdmin } from "@/lib/admin-auth";

/**
 * Generate blogs with AI for a category
 */
export async function generateBlogsWithAI(
  categoryId: string,
  count: number = 5,
  customPrompt?: string
) {
  await requireAdmin();
  try {
    const category = await prisma.blogCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      return { success: false, error: "Category not found" };
    }

    const systemPrompt = `Generate SEO-optimized blog posts in JSON format. Do NOT include code fences. Each blog must include a realistic title, slug, 1-3 sentence description, full markdown content with headings, examples, bullet points, and an optional banner image URL.`;

    const userPrompt = customPrompt
      ? `Generate ${count} blog posts about ${category.name}. ${customPrompt}`
      : `Generate ${count} SEO-optimized blog posts about ${category.name}. Each post should be comprehensive, well-structured with markdown formatting, include practical examples, and be suitable for certification exam preparation.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      return { success: false, error: "No response from AI" };
    }

    // Parse JSON response
    let parsedResponse: any;
    try {
      parsedResponse = JSON.parse(responseText);
    } catch (error) {
      // Try to extract JSON if wrapped in markdown
      const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/) || responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResponse = JSON.parse(jsonMatch[1] || jsonMatch[0]);
      } else {
        return { success: false, error: "Invalid JSON response from AI" };
      }
    }

    // Handle both array and object with blogs array
    let blogs: any[] = [];
    if (Array.isArray(parsedResponse)) {
      blogs = parsedResponse;
    } else if (parsedResponse.blogs && Array.isArray(parsedResponse.blogs)) {
      blogs = parsedResponse.blogs;
    } else if (parsedResponse.posts && Array.isArray(parsedResponse.posts)) {
      blogs = parsedResponse.posts;
    } else {
      return { success: false, error: "Invalid response format from AI" };
    }

    // Validate and save blogs
    const savedBlogs = [];
    for (const blog of blogs.slice(0, count)) {
      if (!blog.title || !blog.slug || !blog.content) {
        continue; // Skip invalid blogs
      }

      // Ensure slug is unique
      const existingBlog = await prisma.blog.findUnique({
        where: { slug: blog.slug },
      });

      if (existingBlog) {
        // Append timestamp to make unique
        blog.slug = `${blog.slug}-${Date.now()}`;
      }

      try {
        const saved = await prisma.blog.create({
          data: {
            title: blog.title,
            slug: blog.slug,
            description: blog.description || blog.shortDescription || "",
            content: blog.content,
            bannerImage: blog.bannerImage || null,
            categoryId,
            status: "published",
          },
        });
        savedBlogs.push(saved);
      } catch (error) {
        console.error(`Error saving blog ${blog.title}:`, error);
      }
    }

    return {
      success: true,
      message: `Generated ${savedBlogs.length} blog posts`,
      blogs: savedBlogs,
    };
  } catch (error: any) {
    console.error("Error generating blogs:", error);
    return { success: false, error: error.message || "Failed to generate blogs" };
  }
}


/**
 * Generate curriculum-based blogs (Certification -> Topic -> Concept)
 */
export async function generateCurriculumBlogs(formData: FormData) {
  await requireAdmin();
  try {
    const certificationId = formData.get("certificationId") as string;
    const topicIds = formData.getAll("topicIds") as string[];
    const conceptIds = formData.getAll("conceptIds") as string[];
    const instructions = formData.get("instructions") as string;

    if (!certificationId || topicIds.length === 0) {
      return { success: false, error: "Missing required fields" };
    }

    const certification = await prisma.certification.findUnique({
      where: { id: certificationId },
      select: { name: true, slug: true },
    });

    if (!certification) return { success: false, error: "Certification not found" };

    let generatedCount = 0;
    const errors: string[] = [];

    // Process each topic
    for (const topicId of topicIds) {
      const topic = await prisma.topic.findUnique({
        where: { id: topicId },
        select: { id: true, name: true, slug: true },
      });
      if (!topic) continue;

      // Find selected concepts for this topic
      const topicConcepts = await prisma.concept.findMany({
        where: {
          topicId: topicId,
          id: { in: conceptIds.length > 0 ? conceptIds : undefined } // If no specific concepts selected, might want to generate for ALL or just Topic overview. 
          // Current logic: If conceptIds matches, generate for them. If conceptIds is empty, maybe just generate Topic Overview?
          // Let's assume if conceptIds are passed, we filter. If not passed (but concepts exist?), we might want to fetch all?
          // The form selects specific concepts. If strictly "conceptIds", then we only generate for those.
        },
        select: { id: true, name: true, slug: true },
      });

      // Strategy:
      // 1. Generate a "Topic Overview" blog if no concepts selected OR always? 
      //    Let's always generate a Topic Overview to serve as the parent node.
      // 2. Generate a blog for each selected concept.

      // 1. Generate Topic Overview
      const topicOverviewPrompt = `
        User Request: Create a comprehensive, interactive "Topic Masterclass" blog post about "${topic.name}" for the ${certification.name} certification.
        Context: The user is studying for ${certification.name}. This is a main topic.
        Tone: Professional, encouraging, deep-dive (better than premium courses).
        Requirements:
        - Title: Engaging, starting with "${topic.name}: ..."
        - Structure: Introduction, Key Concepts Overview, Real-world Application, Exam Relevance, Summary.
        - Relativeness: Mention how this fits into the broader ${certification.name} landscape.
        - Content: Markdown formatted, clear headings, bold key terms.
        ${instructions ? `Special Instructions: ${instructions}` : ""}
      `;

      await generateAndSaveBlog(topicOverviewPrompt, {
        certificationId,
        topicId: topic.id,
        slugBase: `${certification.slug}-${topic.slug}-overview`,
      });
      generatedCount++;

      // 2. Generate Concept Deep-dives
      for (const concept of topicConcepts) {
        const conceptPrompt = `
            User Request: Create an in-depth "Concept Deep Dive" blog post about "${concept.name}" (under topic: ${topic.name}) for the ${certification.name} certification.
            Tone: Interactive, "Premium Course" quality.
            Requirements:
            - Title: Engaging, focused on ${concept.name}.
            - Structure: deep explanation, code snippets/configuration examples (if technical), common pitfalls, exam trick questions.
            - Relativeness: Connect back to topic ${topic.name}.
            ${instructions ? `Special Instructions: ${instructions}` : ""}
         `;

        await generateAndSaveBlog(conceptPrompt, {
          certificationId,
          topicId: topic.id,
          conceptId: concept.id,
          slugBase: `${certification.slug}-${topic.slug}-${concept.slug}`,
        });
        generatedCount++;
      }
    }

    revalidatePath("/learn");
    revalidatePath(`/learn/${certification.slug}`);

    return {
      success: true,
      message: `Successfully generated ${generatedCount} curriculum blog posts.`,
    };

  } catch (error: any) {
    console.error("Error generating curriculum blogs:", error);
    return { success: false, error: error.message };
  }
}

async function generateAndSaveBlog(prompt: string, metadata: { certificationId: string, topicId?: string, conceptId?: string, slugBase: string }) {
  const systemPrompt = `You are an expert technical instructor. Generate an SEO-optimized blog post in JSON format.
     Field requirements:
     - title: String
     - slug: String (derived from title, kebab-case)
     - description: String (1-3 sentences)
     - content: String (Full markdown article)
     - bannerImage: String (optional, use a placeholder like "https://placehold.co/600x400?text=Topic")
     `;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    temperature: 0.7,
  });

  const responseText = completion.choices[0]?.message?.content;
  if (!responseText) throw new Error("No response from AI");

  const blogData = JSON.parse(responseText);
  const uniqueSlug = `${metadata.slugBase}-${Date.now()}`; // Ensure uniqueness

  // Fallback category logic to handle schema mismatches
  let fallbackCategory = await prisma.blogCategory.findFirst();
  if (!fallbackCategory) {
    fallbackCategory = await prisma.blogCategory.create({
      data: { name: "General", slug: "general" }
    });
  }

  // Create blog
  await prisma.blog.create({
    data: {
      title: blogData.title || "Untitled",
      slug: uniqueSlug, // Use our constructed slug base to ensure hierarchy readability, valid uniqueness
      description: blogData.description?.substring(0, 500) || "",
      content: blogData.content || "",
      bannerImage: blogData.bannerImage,
      status: "published",
      certificationId: metadata.certificationId,
      topicId: metadata.topicId,
      conceptId: metadata.conceptId,
      // Provide categoryId to satisfy potential legacy schema requirements
      categoryId: fallbackCategory.id,
    },
  });
}
