import { AIBlogGeneratorForm } from "@/components/admin/ai-blog-generator/ai-blog-generator-form";
import { getBlogCategories } from "@/lib/blog-actions";
import { prisma } from "@/lib/prisma";

async function getFormData() {
  const [categories, certifications, topics, concepts] = await Promise.all([
    getBlogCategories(),
    prisma.certification.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.topic.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        certificationId: true,
      },
    }),
    prisma.concept.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        topicId: true,
      },
    }),
  ]);

  return { categories, certifications, topics, concepts };
}

export default async function AIBlogGeneratorPage() {
  const formData = await getFormData();

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none">
        <h1 className="text-3xl font-bold">AI Blog Generator</h1>
        <p className="text-muted-foreground">
          Generate SEO-optimized course content and blogs using AI
        </p>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <AIBlogGeneratorForm formData={formData} />
      </div>
    </div>
  );
}

