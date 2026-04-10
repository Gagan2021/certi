import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PracticePageClient } from "./practice-client";

interface PracticePageProps {
  params: Promise<{
    cert: string;
    topic: string;
  }>;
}

export default async function PracticePage({ params }: PracticePageProps) {
  const { cert, topic: topicSlug } = await params;
  // Fetch certification and topic
  const [certification, topic] = await Promise.all([
    prisma.certification.findUnique({
      where: { slug: cert },
      select: { id: true, name: true, slug: true },
    }),
    prisma.topic.findFirst({
      where: {
        slug: topicSlug,
        certification: { slug: cert },
      },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  if (!certification || !topic) {
    notFound();
  }

  return (
    <PracticePageClient
      certification={certification}
      topic={topic}
    />
  );
}

export async function generateMetadata({ params }: PracticePageProps) {
  const { cert, topic: topicSlug } = await params;
  const [certification, topic] = await Promise.all([
    prisma.certification.findUnique({
      where: { slug: cert },
      select: { name: true },
    }),
    prisma.topic.findFirst({
      where: {
        slug: topicSlug,
        certification: { slug: cert },
      },
      select: { name: true },
    }),
  ]);

  if (!certification || !topic) {
    return {
      title: "Practice Not Found",
    };
  }

  return {
    title: `${topic.name} Practice - ${certification.name}`,
    description: `Practice ${topic.name} questions for ${certification.name} certification with adaptive difficulty levels.`,
  };
}