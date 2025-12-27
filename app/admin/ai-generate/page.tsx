import { AIGenerateForm } from "@/components/admin/ai-generate/ai-generate-form";
import { prisma } from "@/lib/prisma";

async function getFormData() {
  const [certifications, topics, concepts] = await Promise.all([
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
        certification: {
          select: { id: true, name: true },
        },
      },
    }),
    prisma.concept.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        topicId: true,
        topic: {
          select: { id: true, name: true },
        },
      },
    }),
  ]);

  return { certifications, topics, concepts };
}

export default async function AIGeneratePage() {
  const formData = await getFormData();

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none">
        <h1 className="text-3xl font-bold">AI Question Generation</h1>
        <p className="text-muted-foreground">
          Generate questions using OpenAI GPT-4o-mini
        </p>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <AIGenerateForm formData={formData} />
      </div>
    </div>
  );
}

