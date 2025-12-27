import { notFound } from "next/navigation";
import { CertificationForm } from "@/components/admin/certifications/certification-form";
import { prisma } from "@/lib/prisma";

async function getCertification(id: string) {
  return await prisma.certification.findUnique({
    where: { id },
  });
}

export default async function EditCertificationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const certification = await getCertification(id);

  if (!certification) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Edit Certification</h1>
        <p className="text-muted-foreground">Update certification details</p>
      </div>
      <CertificationForm certification={certification} />
    </div>
  );
}

