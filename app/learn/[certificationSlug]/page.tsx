import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function CourseIntroPage({ params }: { params: Promise<{ certificationSlug: string }> }) {
    const { certificationSlug } = await params;
    const certification = await prisma.certification.findUnique({
        where: { slug: certificationSlug },
        include: {
            topics: {
                orderBy: { order: "asc" },
                take: 1
            },
            _count: {
                select: { topics: true, blogs: true }
            }
        }
    });

    if (!certification) notFound();

    const firstTopic = certification.topics[0];

    return (
        <div className="space-y-8">
            <div className="text-center space-y-4 py-8">
                <h1 className="text-4xl font-bold tracking-tight">{certification.name} Course</h1>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    {certification.description || "Master this certification with our comprehensive, AI-generated interactive curriculum."}
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 max-w-2xl mx-auto">
                <div className="bg-muted/50 p-6 rounded-lg text-center">
                    <h3 className="text-2xl font-bold">{certification._count.topics}</h3>
                    <p className="text-muted-foreground">Topics</p>
                </div>
                <div className="bg-muted/50 p-6 rounded-lg text-center">
                    <h3 className="text-2xl font-bold">{certification._count.blogs}</h3>
                    <p className="text-muted-foreground">Lessons</p>
                </div>
            </div>

            <div className="flex justify-center pt-8">
                {firstTopic ? (
                    <Link href={`/learn/${certification.slug}/${firstTopic.slug}`}>
                        <Button size="lg" className="rounded-full px-8">
                            Start Learning <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    </Link>
                ) : (
                    <p className="text-muted-foreground">Modules are being prepared.</p>
                )}
            </div>
        </div>
    );
}
