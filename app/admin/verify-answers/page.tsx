import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

export default async function VerifyAnswersPage() {
    const mockTests = await prisma.mockTest.findMany({
        orderBy: { createdAt: "desc" },
        include: {
            certification: true,
        },
    });

    // Calculate audit stats for each test
    const reports = await Promise.all(mockTests.map(async (test) => {
        const questions = await prisma.question.findMany({
            where: { id: { in: test.questionIds } },
            select: { verificationStatus: true }
        });
        const total = questions.length;
        const verified = questions.filter(q => q.verificationStatus && q.verificationStatus !== "pending").length;
        const incorrect = questions.filter(q => q.verificationStatus === "incorrect").length;
        const ambiguous = questions.filter(q => q.verificationStatus === "ambiguous").length;
        const progress = total > 0 ? Math.round((verified / total) * 100) : 0;

        return { ...test, stats: { total, verified, incorrect, ambiguous, progress } };
    }));

    return (
        <div className="space-y-8 max-w-7xl mx-auto w-full">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Audit Reports</h1>
                    <p className="text-muted-foreground">Review verification status of mock tests</p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {reports.map((test) => (
                    <Card key={test.id} className="hover:shadow-md transition-shadow cursor-pointer border-slate-200">
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-start mb-2">
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                    {test.certification.name}
                                </Badge>
                                <Badge variant={test.isPublished ? "default" : "secondary"}>
                                    {test.isPublished ? "Published" : "Draft"}
                                </Badge>
                            </div>
                            <CardTitle className="text-lg line-clamp-2" title={test.name}>{test.name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {/* Progress Bar */}
                                <div className="space-y-2">
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>Audit Progress</span>
                                        <span className="font-medium text-slate-900">{test.stats.progress}%</span>
                                    </div>
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-blue-500 transition-all duration-500"
                                            style={{ width: `${test.stats.progress}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                    <div className="p-2 bg-slate-50 rounded border border-slate-100">
                                        <span className="block font-bold text-slate-900">{test.stats.total}</span>
                                        <span className="text-slate-500">Total</span>
                                    </div>
                                    <div className="p-2 bg-red-50 rounded border border-red-100">
                                        <span className="block font-bold text-red-600">{test.stats.incorrect}</span>
                                        <span className="text-red-500">Flagged</span>
                                    </div>
                                    <div className="p-2 bg-amber-50 rounded border border-amber-100">
                                        <span className="block font-bold text-amber-600">{test.stats.ambiguous}</span>
                                        <span className="text-amber-500">Ambiguous</span>
                                    </div>
                                </div>

                                <Button asChild className="w-full group">
                                    <Link href={`/admin/verify-answers/${test.id}`}>
                                        {test.stats.progress === 100 ? "Review Audit" : "Continue Audit"}
                                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                    </Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
                {reports.length === 0 && (
                    <div className="col-span-full text-center py-12 text-muted-foreground bg-slate-50 rounded-lg border border-dashed border-slate-200">
                        No mock tests found. Create one first!
                    </div>
                )}
            </div>
        </div>
    );
}
