import { CertificationList } from "@/components/admin/certifications/certification-list";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

async function getCertifications() {
  return await prisma.certification.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          topics: true,
          questions: true,
        },
      },
    },
  });
}

export default async function CertificationsPage() {
  const certifications = await getCertifications();

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Certifications</h1>
          <p className="text-muted-foreground">Manage all certifications</p>
        </div>
        <Button asChild>
          <Link href="/admin/certifications/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Certification
          </Link>
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <CertificationList certifications={certifications} />
      </div>
    </div>
  );
}

