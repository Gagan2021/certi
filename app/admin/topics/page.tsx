import { TopicList } from "@/components/admin/topics/topic-list";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

async function getTopics() {
  return await prisma.topic.findMany({
    orderBy: [{ certificationId: "asc" }, { order: "asc" }],
    include: {
      certification: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          concepts: true,
          questions: true,
        },
      },
    },
  });
}

export default async function TopicsPage() {
  const topics = await getTopics();

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Topics</h1>
          <p className="text-muted-foreground">Manage topics for certifications</p>
        </div>
        <Button asChild>
          <Link href="/admin/topics/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Topic
          </Link>
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <TopicList topics={topics} />
      </div>
    </div>
  );
}

