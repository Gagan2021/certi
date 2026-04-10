import { Navbar } from "@/components/navbar";
import { CourseSidebar } from "@/components/learn/course-sidebar";
import { CourseProgressBar } from "@/components/learn/course-progress-bar";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function CourseLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ certificationSlug: string }>;
}) {
    const { certificationSlug } = await params;
    
    const certification = await prisma.certification.findUnique({
        where: { slug: certificationSlug },
        include: {
            topics: {
                orderBy: { order: "asc" },
                include: {
                    concepts: {
                        orderBy: { name: "asc" },
                    },
                },
            },
        },
    });

    if (!certification) {
        notFound();
    }

    // Get user session and progress
    const session = await getServerSession(authOptions);
    let completedItems = new Set<string>();
    let totalItems = 0;
    let completedCount = 0;

    // Calculate total items (topics + concepts)
    certification.topics.forEach(topic => {
        totalItems++; // Topic overview
        totalItems += topic.concepts.length; // Concepts
    });

    if (session?.user?.id) {
        const progress = await prisma.courseProgress.findMany({
            where: {
                userId: session.user.id,
                certificationId: certification.id,
                isCompleted: true,
            },
        });

        progress.forEach(p => {
            if (p.topicId && !p.conceptId) {
                // Topic overview completed
                const topic = certification.topics.find(t => t.id === p.topicId);
                if (topic) {
                    completedItems.add(`/learn/${certificationSlug}/${topic.slug}`);
                    completedCount++;
                }
            } else if (p.topicId && p.conceptId) {
                // Concept completed
                const topic = certification.topics.find(t => t.id === p.topicId);
                const concept = topic?.concepts.find(c => c.id === p.conceptId);
                if (topic && concept) {
                    completedItems.add(`/learn/${certificationSlug}/${topic.slug}/${concept.slug}`);
                    completedCount++;
                }
            }
        });
    }

    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <div className="flex flex-1 w-full">
                <CourseSidebar 
                    certification={certification} 
                    topics={certification.topics}
                    completedItems={completedItems}
                />
                <main className="flex-1 overflow-y-auto bg-gradient-to-b from-background to-muted/10">
                    <div className="p-6 md:p-10 max-w-5xl mx-auto">
                        {session?.user && (
                            <CourseProgressBar
                                totalItems={totalItems}
                                completedItems={completedCount}
                                certificationName={certification.name}
                            />
                        )}
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
