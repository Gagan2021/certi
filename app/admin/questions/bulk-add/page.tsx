import { Metadata } from "next";
import { BulkQuestionForm } from "@/components/admin/questions/bulk-question-form";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Bulk Add Questions - Admin Panel",
  robots: {
    index: false,
    follow: false,
  },
};

async function getTopicWithConcepts(topicId: string) {
  return await prisma.topic.findUnique({
    where: { id: topicId },
    include: {
      certification: {
        select: { id: true, name: true }
      },
      concepts: {
        select: {
          id: true,
          name: true,
          difficulty: true,
        },
        orderBy: { name: "asc" }
      }
    }
  });
}

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function BulkAddQuestionsPage({ searchParams }: Props) {
  const { certId, topicId } = await searchParams;

  if (!certId || !topicId) {
    redirect("/admin/questions");
  }

  const topic = await getTopicWithConcepts(topicId as string);

  if (!topic) {
    redirect("/admin/questions");
  }

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href={`/admin/questions?certId=${certId}&topicId=${topicId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Bulk Add Questions</h1>
            <p className="text-muted-foreground">
              Add multiple questions to {topic.name} ({topic.certification.name})
            </p>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <div className="max-w-6xl mx-auto">
          <BulkQuestionForm 
            topicId={topic.id}
            topicName={topic.name}
            certId={certId as string}
            concepts={topic.concepts}
          />
        </div>
      </div>
    </div>
  );
}
