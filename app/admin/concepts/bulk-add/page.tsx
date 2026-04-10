import { BulkConceptForm } from "@/components/admin/concepts/bulk-concept-form";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function BulkAddConceptsPage({ searchParams }: Props) {
  const { certId, topicId } = await searchParams;

  if (!certId || !topicId) {
    redirect("/admin/concepts");
  }

  const topic = await prisma.topic.findUnique({
    where: { id: topicId as string },
    select: {
      id: true,
      name: true,
      certification: {
        select: { id: true, name: true }
      }
    }
  });

  if (!topic) {
    redirect("/admin/concepts");
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href={`/admin/concepts?certId=${certId}&topicId=${topicId}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Bulk Add Concepts</h1>
          <p className="text-muted-foreground">
            Add multiple concepts to {topic.name} ({topic.certification.name})
          </p>
        </div>
      </div>
      <BulkConceptForm 
        topicId={topic.id} 
        topicName={topic.name}
        certId={certId as string}
      />
    </div>
  );
}
