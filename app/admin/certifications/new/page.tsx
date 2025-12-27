import { CertificationForm } from "@/components/admin/certifications/certification-form";

export default function NewCertificationPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Add New Certification</h1>
        <p className="text-muted-foreground">Create a new certification</p>
      </div>
      <CertificationForm />
    </div>
  );
}

