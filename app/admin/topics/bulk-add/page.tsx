import { BulkTopicForm } from "@/components/admin/topics/bulk-topic-form";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function BulkAddTopicsPage({ searchParams }: Props) {
  const { certId } = await searchParams;

  if (!certId) {
    redirect("/admin/topics");
  }

  const certification = await prisma.certification.findUnique({
    where: { id: certId as string },
    select: { id: true, name: true }
  });

  if (!certification) {
    redirect("/admin/topics");
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href={`/admin/topics?certId=${certId}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Bulk Add Topics</h1>
          <p className="text-muted-foreground">
            Add multiple topics to {certification.name}
          </p>
        </div>
      </div>
      <BulkTopicForm certificationId={certification.id} certificationName={certification.name} />
    </div>
  );
}
