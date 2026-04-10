import { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticeInterface } from "@/components/practice/practice-interface";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";
import { requireAuth } from "@/lib/auth-guard";
import { ProtectedRoute } from "@/components/auth/protected-route";

type Props = {
  params: Promise<{ cert: string; topic: string; mode: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cert, topic, mode } = await params;
  const certification = await prisma.certification.findUnique({
    where: { slug: cert },
    select: { name: true },
  });
  const topicData = await prisma.topic.findFirst({
    where: {
      slug: topic,
      certification: { slug: cert },
    },
    select: { name: true },
  });

  if (!certification || !topicData) {
    return { title: "Practice Not Found" };
  }

  const modeLabel = {
    basic: "Basic",
    standard: "Standard",
    advanced: "Advanced",
    custom: "Custom",
  }[mode] || mode;

  return {
    title: `${certification.name} - ${topicData.name} ${modeLabel} Practice`,
    description: `Practice ${topicData.name} with ${modeLabel.toLowerCase()} question set`,
  };
}

async function getPracticeData(certSlug: string, topicSlug: string, mode: string) {
  try {
    const certification = await prisma.certification.findUnique({
      where: { slug: certSlug },
    });

    if (!certification) return null;

    const topic = await prisma.topic.findFirst({
      where: {
        slug: topicSlug,
        certificationId: certification.id,
      },
      include: {
        questions: {
          include: {
            options: true,
            concepts: {
              select: {
                conceptId: true,
              },
            },
          },
        },
      },
    });

    if (!topic) return null;

    // Determine question count based on mode
    let questionCount = 10;
    if (mode === "standard") questionCount = 20;
    if (mode === "advanced") questionCount = 30;
    if (mode === "custom") questionCount = 10; // Will be set by user

    // Get questions (in production, add proper filtering and randomization)
    // Get questions (in production, add proper filtering and randomization)
    const questions = topic.questions.slice(0, questionCount).map(q => ({
      ...q,
      // Map difficulty 1-5 to string labels
      difficulty: ["Easy", "Basic", "Medium", "Hard", "Expert"][q.difficulty - 1] || "Medium"
    }));

    return {
      certification,
      topic,
      questions,
      mode,
    };
  } catch (error) {
    console.error("Error fetching practice data:", error);
    return null;
  }
}

import { ensureEnrollment } from "@/lib/enrollment";

// ...

export default async function PracticePage({ params }: Props) {
  const { cert, topic, mode } = await params;

  // Require authentication
  const session = await requireAuth(`/${cert}/${topic}/practice/${mode}`);

  const data = await getPracticeData(cert, topic, mode);

  if (data?.certification) {
    await ensureEnrollment(session.user.id, data.certification.id);
  }

  if (!data) {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    "name": `${data.certification.name} - ${data.topic.name} Practice Quiz`,
    "description": `Practice questions for ${data.topic.name} in ${mode} mode.`,
    "educationalUse": "Practice",
    "learningResourceType": "Assessment",
    "about": {
      "@type": "Thing",
      "name": data.topic.name
    },
    "hasPart": data.questions.map((q) => ({
      "@type": "Question",
      "name": q.question.slice(0, 150),
      "suggestedAnswer": {
        "@type": "Answer",
        "text": q.options.find((o) => o.isCorrect)?.text || "Correct Answer"
      }
    }))
  };

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <PracticeInterface
        certification={data.certification}
        topic={data.topic}
        questions={data.questions}
        mode={mode}
      />
    </div>
  );
}

