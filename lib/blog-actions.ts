"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAIConfig, generateAICompletion } from "@/lib/ai-client";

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

    const systemPrompt = `Generate premium, interactive blog posts in JSON format. 
    Each blog must include:
    - Introduction with a hook.
    - mermaid.js diagrams where applicable (wrapped in \`\`\`mermaid\`).
    - Analogies and "Real World Scenarios".
    - Interactive "Knowledge Check" quizzes using <details><summary> tags.
    - "Pro Tips" callouts.
    - Full markdown content.`;

    const userPrompt = customPrompt
      ? `Generate ${count} blog posts about ${category.name}. ${customPrompt}`
      : `Generate ${count} SEO-optimized blog posts about ${category.name}. Each post should be comprehensive, well-structured with markdown formatting, include practical examples, and be suitable for certification exam preparation.`;

    // Get AI Config
    const aiConfig = await getAIConfig("blog");

    // Call AI API
    const responseText = await generateAICompletion(aiConfig, [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ], { maxTokens: 4000 });

    if (!responseText) {
      return { success: false, error: "No response from AI" };
    }

    // Parse JSON response
    let parsedResponse: any;
    try {
      // Clean content
      let text = responseText.trim();
      // Remove potential markdown wrappers
      text = text.replace(/```json\n?/g, "").replace(/```\n?/g, "");

      const jsonMatch = text.match(/\[[\s\S]*\]/) || text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedResponse = JSON.parse(jsonMatch[0]);
      } else {
        parsedResponse = JSON.parse(text);
      }
    } catch (error) {
      console.error("JSON parsing error", error);
      return { success: false, error: "Invalid JSON response from AI" };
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
        // Append short random suffix to make unique (AdSense-friendly)
        const randomSuffix = Math.random().toString(36).substring(2, 8);
        blog.slug = `${blog.slug}-${randomSuffix}`;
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
  } finally {
    revalidatePath("/blogs");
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
          id: { in: conceptIds.length > 0 ? conceptIds : undefined }
        },
        select: { id: true, name: true, slug: true },
      });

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
        slugBase: `${topic.slug}-overview`,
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
          slugBase: `${topic.slug}-${concept.slug}`,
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
  const systemPrompt = `You are an expert technical instructor creating a premium, interactive blog post.
     
     Output Format: JSON object
     
     Content Requirements:
     1. **Interactive & Visual**: 
        - **Code Blocks**: ALWAYS use proper markdown code blocks with language specification:
          \`\`\`javascript
          var gr = new GlideRecord('incident');
          gr.addQuery('active', true);
          \`\`\`
          NEVER put code in plain paragraphs. ALWAYS wrap code in triple backticks with language.
        - **Mermaid Diagrams**: For architectures or flows, use strictly \`\`\`mermaid ... \`\`\` code blocks. Do not mention "Overview" or "Diagram" as text, just show the diagram.
        - **Section Headers**: Use emojis (e.g., 🚀, 💡, 🏗️).
        - **Knowledge Check**: MUST use this EXACT HTML structure for quizzes (DO NOT wrap this in \`\`\`html\`\`\` code blocks, put it directly in the markdown):
          <details class="group bg-slate-50 dark:bg-slate-900 border rounded-lg p-2 my-4">
            <summary class="cursor-pointer font-medium p-2 list-none flex items-center gap-2">
              <span>🧠 Knowledge Check</span>
              <span class="text-sm text-gray-400 font-normal ml-auto">(Click to reveal)</span>
            </summary>
            <div class="p-4 pt-0 text-sm">
              <p class="font-semibold mb-2">Question goes here?</p>
              <ul class="list-disc pl-4 space-y-1 mb-4">
                <li>Option A</li>
                <li>Option B...</li>
              </ul>
              <p class="text-green-600 dark:text-green-400 font-bold">✅ Correct Answer: Option B - Explanation here.</p>
            </div>
          </details>
     
     2. **Structure**: 
        - Title: Catchy and professional.
        - Slug: Kebab-case.
        - Description: SEO-optimized, 2-3 sentences.
        - Content: Full markdown.
          - **NO Title Header**: Do NOT put the blog title at the top of the content.
          - Intro: Hook the reader.
          - Core Concepts: Deep dive with analogies ("Think of X as Y...").
          - Practical Examples: ALWAYS use proper markdown code blocks with language (javascript, python, bash, etc.).
          - Visuals: Insert valid Mermaid diagrams where complex logic exists.
          - "Pro Tips" 💡 and "Warnings" ⚠️ callouts.
          - Conclusion & Summary.
     
     3. **JSON Fields**:
     - title: String
     - slug: String
     - description: String
     - content: String (The rich markdown content with PROPER code blocks)
     - bannerImage: String (Use a relevant placeholder from https://placehold.co/1200x600/png?text=Topic+Name)
     
     CRITICAL: ALL code examples MUST be in proper markdown code blocks with language specification. NEVER put code in plain text paragraphs.
     `;

  // Get AI Config (reusing 'blog' task config)
  const aiConfig = await getAIConfig("blog");

  // Call AI API
  const responseText = await generateAICompletion(aiConfig, [
    { role: "system", content: systemPrompt },
    { role: "user", content: prompt }
  ], { maxTokens: 4000 });

  if (!responseText) throw new Error("No response from AI");

  // Basic cleanup
  let cleanText = responseText.trim();
  cleanText = cleanText.replace(/```json\n?/g, "").replace(/```\n?/g, "");

  const blogData = JSON.parse(cleanText);

  // CLEANING LOGIC: Remove markdown code fences wrapping the HTML details block
  if (blogData.content) {
    // This regex looks for ```html or ``` wrapping a <details> block and removes the fences
    blogData.content = blogData.content.replace(/```html\s*(<details[\s\S]*?<\/details>)\s*```/g, '$1');
    blogData.content = blogData.content.replace(/```\s*(<details[\s\S]*?<\/details>)\s*```/g, '$1');
  }

  // Try to use the clean slug base first
  let uniqueSlug = metadata.slugBase;

  // Check if slug exists - if it does, append a short random suffix instead of timestamp
  const existing = await prisma.blog.findUnique({ where: { slug: uniqueSlug } });
  if (existing) {
    // Generate a short 6-character random suffix for uniqueness
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    uniqueSlug = `${metadata.slugBase}-${randomSuffix}`;
  }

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
