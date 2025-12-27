import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { MockTestInterface } from "@/components/mock-tests/mock-test-interface";
import { requireAuth } from "@/lib/auth-guard";
import { ensureEnrollment } from "@/lib/enrollment";

interface Props {
    params: Promise<{ certSlug: string; mockId: string }>;
}

const DIFFICULTY_MAP: Record<number, string> = {
    1: "Easy",
    2: "Basic",
    3: "Medium",
    4: "Hard",
    5: "Expert"
};

export default async function DefinedMockTestPage({ params }: Props) {
    const { certSlug, mockId } = await params;

    // Auth & Permission
    const session = await requireAuth(`/mock-tests/${certSlug}/${mockId}/start`);

    // Fetch Certification & Specific Mock Test
    const certification = await prisma.certification.findUnique({
        where: { slug: certSlug },
    });

    if (!certification) return notFound();

    // Ensure enrollment
    await ensureEnrollment(session.user.id, certification.id);

    // Fetch the defined mock test
    const mockTest = await prisma.mockTest.findUnique({
        where: { id: mockId },
        include: {
            certification: true
        }
    });

    if (!mockTest) return notFound();

    // Fetch the specific questions for this mock test
    // Prisma workaround: We stored questionIds in a string array
    const questions = await prisma.question.findMany({
        where: {
            id: { in: mockTest.questionIds }
        },
        include: {
            options: true,
            concepts: { select: { conceptId: true } }
        }
    });

    if (questions.length === 0) {
        return (
            <div className="container py-12 text-center min-h-screen flex flex-col items-center justify-center">
                <h1 className="text-2xl font-bold mb-4">Empty Test</h1>
                <p className="text-muted-foreground">This mock test appears to have no questions.</p>
            </div>
        )
    }

    // Transform questions
    const transformedQuestions = questions.map(q => ({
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

    // For a defined mock, we might want to preserve the order if desired?
    // Current schema doesn't store order in `questionIds`, but we can shuffle or keep DB order.
    // Usually mocks are randomized or fixed? Let's just shuffle or keep them as is.
    // Since `findMany` doesn't guarantee order based on `in` array, it's effectively random-ish.

    return (
        <div className="min-h-screen bg-background">
            <MockTestInterface
                certification={certification}
                questions={transformedQuestions}
                timeLimitMinutes={mockTest.timeLimit || 90}
                mockTestId={mockTest.id} // Pass this so we can track it specifically against the mockTest schema
            />
        </div>
    );
}
