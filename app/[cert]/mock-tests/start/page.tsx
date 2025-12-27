import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { MockTestInterface } from "@/components/mock-tests/mock-test-interface";
import { requireAuth } from "@/lib/auth-guard";

interface Props {
    params: Promise<{ cert: string }>;
}

const DIFFICULTY_MAP: Record<number, string> = {
    1: "Easy",
    2: "Basic",
    3: "Medium",
    4: "Hard",
    5: "Expert"
};

import { ensureEnrollment } from "@/lib/enrollment";

// ...

export default async function MockTestStartPage({ params }: Props) {
    const { cert } = await params;

    // Auth check
    const session = await requireAuth(`/${cert}/mock-tests/start`);

    const certification = await prisma.certification.findUnique({
        where: { slug: cert },
        include: {
            topics: {
                include: {
                    questions: {
                        include: {
                            options: true,
                            concepts: {
                                select: { conceptId: true }
                            },
                        },
                    },
                },
            },
        },
    });

    if (certification) {
        await ensureEnrollment(session.user.id, certification.id);
    }

    if (!certification) {
        notFound();
    }

    // Flatten questions from all topics
    const allQuestions = certification.topics.flatMap(topic => topic.questions);

    if (allQuestions.length === 0) {
        return (
            <div className="container py-12 text-center min-h-screen flex flex-col items-center justify-center">
                <h1 className="text-2xl font-bold mb-4">No Questions Found</h1>
                <p className="text-muted-foreground">This certification does not have any questions yet.</p>
            </div>
        );
    }

    // Transform questions to match interface requirements
    const transformedQuestions = allQuestions.map(q => ({
        id: q.id,
        question: q.question,
        difficulty: DIFFICULTY_MAP[q.difficulty] || "Medium",
        explanation: q.explanation,
        options: q.options.map(opt => ({
            id: opt.id,
            text: opt.text,
            isCorrect: opt.isCorrect,
            order: opt.order
        })),
        concepts: q.concepts
    }));

    // Shuffle questions for the mock test
    const shuffledQuestions = [...transformedQuestions].sort(() => Math.random() - 0.5);

    return (
        <div className="min-h-screen bg-background">
            <MockTestInterface
                certification={certification}
                questions={shuffledQuestions}
                timeLimitMinutes={90}
            />
        </div>
    );
}
