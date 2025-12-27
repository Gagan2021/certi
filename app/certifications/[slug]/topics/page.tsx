import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const certification = await prisma.certification.findUnique({
    where: { slug },
    select: { name: true },
  });

  if (!certification) {
    return { title: "Topics Not Found" };
  }

  return {
    title: `${certification.name} Topics - Practice by Topic`,
    description: `Browse all topics for ${certification.name} certification`,
  };
}

async function getCertificationWithTopics(slug: string) {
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
    console.error("Error fetching topics:", error);
    return null;
  }
}

export default async function TopicsPage({ params }: Props) {
  const { slug } = await params;
  const certification = await getCertificationWithTopics(slug);

  if (!certification) {
    notFound();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12">
        <div className="space-y-8">
          <div>
            <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
              <Link href="/certifications" className="hover:text-foreground">Certifications</Link>
              <span>/</span>
              <Link href={`/certifications/${slug}`} className="hover:text-foreground">
                {certification.name}
              </Link>
              <span>/</span>
              <span>Topics</span>
            </div>
            <h1 className="text-4xl font-bold mb-4">{certification.name} Topics</h1>
            <p className="text-muted-foreground">
              Select a topic to start practicing with Basic, Standard, Advanced, or Custom question sets
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certification.topics.map((topic) => (
              <Link key={topic.id} href={`/${slug}/${topic.slug}/practice/basic`}>
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle>{topic.name}</CardTitle>
                    {topic.description && (
                      <CardDescription>{topic.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-2">
                      <Link
                        href={`/${slug}/${topic.slug}/practice/basic`}
                        className="text-sm text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Basic
                      </Link>
                      <span className="text-muted-foreground">•</span>
                      <Link
                        href={`/${slug}/${topic.slug}/practice/standard`}
                        className="text-sm text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Standard
                      </Link>
                      <span className="text-muted-foreground">•</span>
                      <Link
                        href={`/${slug}/${topic.slug}/practice/advanced`}
                        className="text-sm text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Advanced
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

