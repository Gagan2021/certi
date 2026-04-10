import { TopicForm } from "@/components/admin/topics/topic-form";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

async function getCertifications() {
  return await prisma.certification.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
    },
  });
}

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function NewTopicPage({ searchParams }: Props) {
  const { certId } = await searchParams;
  const certifications = await getCertifications();

  // Get certification name if certId is provided
  let certName = null;
  if (certId) {
    const cert = await prisma.certification.findUnique({
      where: { id: certId as string },
      select: { name: true }
    });
    certName = cert?.name;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        {certId && (
          <Button variant="outline" size="icon" asChild>
            <Link href={`/admin/topics?certId=${certId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
        )}
        <div>
          <h1 className="text-3xl font-bold">Add New Topic</h1>
          <p className="text-muted-foreground">
            {certName ? `Create a new topic for ${certName}` : "Create a new topic"}
          </p>
        </div>
      </div>
      <TopicForm certifications={certifications} preSelectedCertId={certId as string | undefined} />
    </div>
  );
}

