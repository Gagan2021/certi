import { Metadata } from "next";
import { SelectionList } from "@/components/admin/concepts/selection-list";
import { ViewQuestionsList } from "@/components/admin/questions/view-questions-list";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "View Questions - Admin Panel",
  robots: {
    index: false,
    follow: false,
  },
};

async function getCertifications() {
  return await prisma.certification.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      _count: {
        select: { questions: true }
      }
    }
  });
}

async function getQuestionsGroupedByTopic(certId: string) {
  const certification = await prisma.certification.findUnique({
    where: { id: certId },
    select: {
      id: true,
      name: true,
      topics: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          name: true,
          questions: {
            orderBy: { createdAt: "desc" },
            include: {
              options: {
                orderBy: { order: "asc" }
              },
              concepts: {
                include: {
                  concept: true,
                },
              },
              _count: {
                select: {
                  questionAttempts: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return certification;
}

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ViewQuestionsPage({ searchParams }: Props) {
  const { certId } = await searchParams;

  // Level 1: Select Certification
  if (!certId) {
    const certifications = await getCertifications();
    return (
      <div className="flex flex-col h-full space-y-8">
        <div className="flex-none">
          <h1 className="text-3xl font-bold">View Questions</h1>
          <p className="text-muted-foreground">Select a certification to view all questions</p>
        </div>
        <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
          <SelectionList
            items={certifications.map(c => ({
              id: c.id,
              name: c.name,
              description: c.description,
              count: c._count.questions
            }))}
            type="certification"
            baseUrl="/admin/questions/view"
            paramKey="certId"
          />
        </div>
      </div>
    );
  }

  // Level 2: Show Questions Grouped by Topic
  const certification = await getQuestionsGroupedByTopic(certId as string);

  if (!certification) {
    return (
      <div className="flex flex-col h-full space-y-8">
        <div className="flex-none">
          <h1 className="text-3xl font-bold">Certification Not Found</h1>
          <p className="text-muted-foreground">The selected certification does not exist</p>
        </div>
        <div className="flex gap-4">
          <Button asChild>
            <Link href="/admin/questions/view">
              Go Back
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/admin/questions/view">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Questions: {certification.name}</h1>
            <p className="text-muted-foreground">
              View and manage all questions grouped by topic
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <ViewQuestionsList 
          certification={certification}
          certId={certId as string}
        />
      </div>
    </div>
  );
}
