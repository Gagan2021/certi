import { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  title: "IT Certifications - Practice Tests & Mock Exams",
  description: "Browse all available IT certifications. Practice with topic-wise questions, full mock tests, and adaptive retests.",
  openGraph: {
    title: "IT Certifications - Practice Tests & Mock Exams",
    description: "Browse all available IT certifications",
  },
};

type CertificationWithRelations = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  provider: string | null;
  _count: {
    topics: number;
  };
};

async function getCertifications() {
  try {
    return await prisma.certification.findMany({
      where: { isPublic: true },
      orderBy: { name: "asc" },
      include: {
        topics: {
          select: { id: true },
        },
        _count: {
          select: { topics: true },
        },
      },
    });
  } catch (error) {
    console.error("Error fetching certifications:", error);
    return [];
  }
}

export default async function CertificationsPage() {
  const certifications = await getCertifications();

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12">
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4">IT Certifications</h1>
            <p className="text-muted-foreground text-lg">
              Choose a certification to start practicing with topic-wise questions and mock tests
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(certifications as CertificationWithRelations[]).map((cert) => (
              <Link key={cert.id} href={`/certifications/${cert.slug}`}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle>{cert.name}</CardTitle>
                    <CardDescription>{cert.description || "Practice tests and mock exams"}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span>{cert._count.topics} Topics</span>
                      <span>{cert.provider || "IT"}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {certifications.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No certifications available yet. Check back soon!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

