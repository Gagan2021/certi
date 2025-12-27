import { notFound } from "next/navigation";
import { TopicForm } from "@/components/admin/topics/topic-form";
import { prisma } from "@/lib/prisma";

async function getTopic(id: string) {
  return await prisma.topic.findUnique({
    where: { id },
  });
}

async function getCertifications() {
  return await prisma.certification.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
    },
  });
}

export default async function EditTopicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [topic, certifications] = await Promise.all([
    getTopic(id),
    getCertifications(),
  ]);

  if (!topic) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Edit Topic</h1>
        <p className="text-muted-foreground">Update topic details</p>
      </div>
      <TopicForm topic={topic} certifications={certifications} />
    </div>
  );
}

