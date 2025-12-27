import { Navbar } from "@/components/navbar";
import { CourseSidebar } from "@/components/learn/course-sidebar";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export default async function CourseLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: { certificationSlug: string };
}) {
    const certification = await prisma.certification.findUnique({
        where: { slug: params.certificationSlug },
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

    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <div className="flex flex-1 w-full">
                <CourseSidebar certification={certification} topics={certification.topics} />
                <main className="flex-1 overflow-y-auto">
                    <div className="p-6 md:p-10 max-w-4xl mx-auto">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
