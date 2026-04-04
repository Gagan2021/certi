import { Navbar } from "@/components/navbar";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { MockTest, Attempt } from "@prisma/client"; // Prisma Client types
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowLeft, Clock, HelpCircle, CheckCircle2, Play, Lock } from "lucide-react";
import { requireAuth } from "@/lib/auth-guard";
import { ensureEnrollment } from "@/lib/enrollment";

interface Props {
    params: Promise<{ certSlug: string }>;
}

export const dynamic = 'force-dynamic';

export default async function CertificationMocksPage({ params }: Props) {
    const { certSlug } = await params;

    // 1. Auth & Data Fetching
    const session = await requireAuth(`/mock-tests/${certSlug}`);

    const certification = await prisma.certification.findUnique({
        where: { slug: certSlug },
        include: {
            _count: { select: { questions: true } },
            mockTests: {
                where: { isPublished: true },
                orderBy: { name: 'asc' }
            }
        }
    });

    if (!certification) return notFound();

    // 2. Ensure Enrollment (Server Side)
    await ensureEnrollment(session.user.id, certification.id);

    // 3. User Progress specific to this certification's mock tests
    // We want to see if the user has passed them.
    const userAttempts = await prisma.attempt.findMany({
        where: {
            userId: session.user.id,
            certificationId: certification.id,
            mockTestId: { in: certification.mockTests.map((m: MockTest) => m.id) }
        }
    });

    // Prepare standard sets (Simulated for now if few Defined Mocks exist)
    // Logic: 
    // If defined MockTests exist in DB, show them.
    // ALWAYS show a "Randomized Full Mock" option as a fallback or primary option.

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Navbar />
            <div className="container py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

                {/* Header */}
                <div className="mb-10">
                    <Link href="/mock-tests" className="text-muted-foreground hover:text-primary mb-4 inline-flex items-center text-sm transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Certifications
                    </Link>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2 flex items-center gap-3">
                                {certification.name}
                                <Badge variant="secondary" className="text-lg px-3 py-1 font-normal">Mock Exams</Badge>
                            </h1>
                            <p className="text-lg text-muted-foreground">
                                Select a test to begin. You are enrolled in this certification.
                            </p>
                        </div>
                        <div className="bg-primary/10 px-4 py-2 rounded-lg border border-primary/20">
                            <span className="text-sm font-semibold text-primary block">Question Bank</span>
                            <span className="text-2xl font-bold">{certification._count.questions} Questions</span>
                        </div>
                    </div>
                </div>

                {/* Tests Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">

                    {/* 1. The Dynamic "Full Standard" Mock (Always Available) */}
                    <Card className="flex flex-col border-l-4 border-l-blue-500 hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <HelpCircle className="w-24 h-24" />
                        </div>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-xl">
                                Full Mock Exam
                                <Badge className="bg-blue-500 hover:bg-blue-600">Recommended</Badge>
                            </CardTitle>
                            <CardDescription>
                                Comprehensive test covering all topics with randomized questions.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 flex-1">
                            <div className="flex items-center gap-3 text-sm text-foreground/80">
                                <Clock className="w-4 h-4 text-blue-500" />
                                <span>90 Minutes</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-foreground/80">
                                <HelpCircle className="w-4 h-4 text-blue-500" />
                                <span>65 Questions (Randomized)</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-foreground/80">
                                <CheckCircle2 className="w-4 h-4 text-blue-500" />
                                <span>Pass Score: 90%</span>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button className="w-full text-lg py-6 shadow-blue-900/20 shadow-lg" size="lg" asChild>
                                <Link href={`/${certification.slug}/mock-tests/start`}>
                                    Start Exam <Play className="ml-2 w-5 h-5" />
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* 2. Defined Mock Tests (If any exist in DB) */}
                    {certification.mockTests.map((mock: MockTest, index: number) => {
                        const bestAttempt = userAttempts
                            .filter((a: Attempt) => a.mockTestId === mock.id)
                            .sort((a: Attempt, b: Attempt) => (b.score || 0) - (a.score || 0))[0];

                        return (
                            <Card key={mock.id} className={`flex flex-col border-l-4 hover:shadow-xl transition-all duration-300 relative overflow-hidden group ${bestAttempt?.score && bestAttempt.score >= 90 ? 'border-l-green-500' : 'border-l-primary'}`}>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-xl">
                                        {mock.name}
                                        {bestAttempt?.score && bestAttempt.score >= 90 && <Badge className="bg-green-500">Passed</Badge>}
                                    </CardTitle>
                                    <CardDescription className="line-clamp-2">{mock.description || "Specialized practice set."}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 flex-1">
                                    <div className="flex items-center gap-3 text-sm text-foreground/80">
                                        <Clock className="w-4 h-4 text-primary" />
                                        <span>{mock.timeLimit || 90} Minutes</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-foreground/80">
                                        <HelpCircle className="w-4 h-4 text-primary" />
                                        <span>{mock.totalQuestions} Questions</span>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm text-foreground/80">
                                        <CheckCircle2 className="w-4 h-4 text-primary" />
                                        <span>Pass Score: {mock.passingScore}%</span>
                                    </div>
                                    {bestAttempt && (
                                        <div className="mt-4 p-2 bg-muted/50 rounded text-center text-sm font-semibold">
                                            Best Score: <span className={bestAttempt.score && bestAttempt.score >= 90 ? "text-green-600" : "text-yellow-600"}>{Math.round(bestAttempt.score || 0)}%</span>
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter>
                                    <Button className="w-full text-lg py-6" variant={bestAttempt?.score && bestAttempt.score >= 90 ? "outline" : "default"} asChild>
                                        <Link href={`/mock-tests/${certSlug}/${mock.id}/start`}>
                                            {bestAttempt ? "Retake Exam" : "Start Exam"} <Play className="ml-2 w-5 h-5" />
                                        </Link>
                                    </Button>
                                </CardFooter>
                            </Card>
                        )
                    })}

                    {/* 3. Placeholder Mocks if empty (To satisfy user request for "1, 2, 3") */}
                    {certification.mockTests.length === 0 && Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i} className="flex flex-col border border-dashed hover:border-primary/50 transition-colors opacity-70">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-xl text-muted-foreground">
                                    Practice Set {i + 1}
                                    <Badge variant="outline">Coming Soon</Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
                                <Lock className="w-12 h-12 mb-2 opacity-20" />
                                <p>This curated test set is currently under development.</p>
                            </CardContent>
                        </Card>
                    ))}

                </div>
            </div>
        </div>
    );
}
