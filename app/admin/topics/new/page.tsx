import { TopicForm } from "@/components/admin/topics/topic-form";
import { prisma } from "@/lib/prisma";

async function getCertifications() {
  return await prisma.certification.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
    },
  });
}

export default async function NewTopicPage() {
  const certifications = await getCertifications();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Add New Topic</h1>
        <p className="text-muted-foreground">Create a new topic</p>
      </div>
      <TopicForm certifications={certifications} />
    </div>
  );
}

