import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";
import { BookOpen, Play, Target, FileText } from "lucide-react";
import { StartPracticeButton } from "@/components/auth/start-practice-button";
import { CertificationPageClient } from "@/components/certifications/certification-page-client";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const certification = await prisma.certification.findUnique({
    where: { slug },
  });

  if (!certification) {
    return {
      title: "Certification Not Found",
    };
  }

  return {
    title: `${certification.name} - Practice Tests & Mock Exams`,
    description: certification.description || `Practice ${certification.name} certification with topic-wise questions and full mock tests`,
    openGraph: {
      title: `${certification.name} - Practice Tests`,
      description: certification.description || `Practice ${certification.name} certification`,
    },
  };
}

export async function generateStaticParams() {
  const certifications = await prisma.certification.findMany({
    select: { slug: true },
  });

  return certifications.map((cert) => ({
    slug: cert.slug,
  }));
}

async function getCertification(slug: string) {
  try {
    return await prisma.certification.findUnique({
      where: { slug },
      include: {
        topics: {
          orderBy: { name: "asc" },
        },
      },
    });
  } catch (error) {
    console.error("Error fetching certification:", error);
    return null;
  }
}

export default async function CertificationPage({ params }: Props) {
  const { slug } = await params;
  const certification = await getCertification(slug);

  if (!certification) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": certification.name,
    "description": certification.description || `Comprehensive course for ${certification.name} certification.`,
    "provider": {
      "@type": "Organization",
      "name": certification.provider || "CertiPrep",
      "sameAs": "https://certiprep.space"
    },
    "hasCourseInstance": {
      "@type": "CourseInstance",
      "courseMode": "online",
      "courseWorkload": "Self-paced"
    },
    "offers": {
      "@type": "Offer",
      "category": "Free",
      "priceCurrency": "USD",
      "price": "0"
    }
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <div className="container py-12">
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Link href="/certifications" className="text-muted-foreground hover:text-foreground">
                Certifications
              </Link>
              <span>/</span>
              <span>{certification.name}</span>
            </div>
            <h1 className="text-4xl font-bold mb-4">{certification.name}</h1>
            {certification.description && (
              <p className="text-muted-foreground text-lg mb-6">{certification.description}</p>
            )}
            {certification.provider && (
              <Badge variant="secondary">{certification.provider}</Badge>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card>
              <CardHeader>
                <BookOpen className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Topic Practice</CardTitle>
                <CardDescription>Practice by topic with customizable question sets</CardDescription>
              </CardHeader>
              <CardContent>
                <CertificationPageClient certSlug={slug} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Play className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Mock Tests</CardTitle>
                <CardDescription>Full-length timed exams with real exam simulation</CardDescription>
              </CardHeader>
              <CardContent>
                <StartPracticeButton
                  certSlug={slug}
                  href={`/${slug}/mock-tests`}
                  variant="outline"
                >
                  Take Mock Test
                </StartPracticeButton>
              </CardContent>
            </Card>
          </div>

          <div id="topics-section">
            <h2 className="text-2xl font-bold mb-6">Topics</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {certification.topics.map((topic) => (
                <Card key={topic.id} className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <FileText className="h-6 w-6 text-primary" />
                      <CardTitle className="text-lg">{topic.name}</CardTitle>
                    </div>
                    {topic.description && (
                      <CardDescription>{topic.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <StartPracticeButton
                      certSlug={slug}
                      topicSlug={topic.slug}
                      mode="basic"
                      className="w-full"
                      size="sm"
                    >
                      Start Practicing
                    </StartPracticeButton>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

