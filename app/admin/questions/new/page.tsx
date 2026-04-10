import { Metadata } from "next";
import { QuestionForm } from "@/components/admin/questions/question-form";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Add Question - Admin Panel",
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

export default async function NewQuestionPage({ searchParams }: Props) {
  const { certId, topicId } = await searchParams;

  if (!topicId) {
    return (
      <div className="flex flex-col h-full space-y-8">
        <div className="flex-none">
          <h1 className="text-3xl font-bold">Add Question</h1>
          <p className="text-muted-foreground text-red-500">
            Please select a topic first from the questions page
          </p>
        </div>
        <div className="flex gap-4">
          <Button asChild>
            <Link href="/admin/questions">
              Go to Questions
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const topic = await getTopicWithConcepts(topicId as string);

  if (!topic) {
    return (
      <div className="flex flex-col h-full space-y-8">
        <div className="flex-none">
          <h1 className="text-3xl font-bold">Topic Not Found</h1>
          <p className="text-muted-foreground">The selected topic does not exist</p>
        </div>
        <div className="flex gap-4">
          <Button asChild>
            <Link href="/admin/questions">
              Go to Questions
            </Link>
          </Button>
        </div>
      </div>
    );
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
            <h1 className="text-3xl font-bold">Add Question</h1>
            <p className="text-muted-foreground">
              Add a new question to {topic.name} ({topic.certification.name})
            </p>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <div className="max-w-4xl mx-auto">
          <QuestionForm 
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
