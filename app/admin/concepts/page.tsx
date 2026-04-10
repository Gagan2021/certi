import { ConceptList } from "@/components/admin/concepts/concept-list";
import { SelectionList } from "@/components/admin/concepts/selection-list";
import { Button } from "@/components/ui/button";
import { Plus, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

async function getCertifications() {
    return await prisma.certification.findMany({
        orderBy: { name: "asc" },
        select: {
            id: true,
            name: true,
            description: true,
            _count: {
                select: { topics: true }
            }
        }
    });
}

async function getTopics(certId: string) {
    return await prisma.topic.findMany({
        where: { certificationId: certId },
        orderBy: { order: "asc" },
        select: {
            id: true,
            name: true,
            description: true,
            _count: {
                select: { concepts: true }
            }
        }
    });
}

async function getConcepts(topicId: string) {
    return await prisma.concept.findMany({
        where: { topicId },
        orderBy: { updatedAt: "desc" },
        include: {
            topic: {
                select: {
                    id: true,
                    name: true,
                    certification: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
            _count: {
                select: {
                    questions: true
                }
            }
        },
    });
}

interface Props {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ConceptsPage({ searchParams }: Props) {
    const { certId, topicId } = await searchParams;

    // Level 1: Select Certification
    if (!certId) {
        const certifications = await getCertifications();
        return (
            <div className="flex flex-col h-full space-y-8">
                <div className="flex-none">
                    <h1 className="text-3xl font-bold">Concepts</h1>
                    <p className="text-muted-foreground">Select a certification to manage concepts</p>
                </div>
                <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
                    <SelectionList
                        items={certifications.map(c => ({
                            id: c.id,
                            name: c.name,
                            description: c.description,
                            count: c._count.topics
                        }))}
                        type="certification"
                        baseUrl="/admin/concepts"
                        paramKey="certId"
                    />
                </div>
            </div>
        );
    }

    // Level 2: Select Topic
    if (!topicId) {
        const topics = await getTopics(certId as string);
        const cert = await prisma.certification.findUnique({
            where: { id: certId as string }, select: { name: true }
        });

        return (
            <div className="flex flex-col h-full space-y-8">
                <div className="flex-none space-y-4">
                    <div className="flex items-center gap-4">
                        <Button variant="outline" size="icon" asChild>
                            <Link href="/admin/concepts">
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold">{cert?.name} Topics</h1>
                            <p className="text-muted-foreground">Select a topic to view its concepts</p>
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <Button asChild>
                            <Link href={`/admin/topics/new?certId=${certId}`}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add New Topic
                            </Link>
                        </Button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
                    <SelectionList
                        items={topics.map(t => ({
                            id: t.id,
                            name: t.name,
                            description: t.description,
                            count: t._count.concepts
                        }))}
                        type="topic"
                        baseUrl="/admin/concepts"
                        paramKey="topicId"
                        currentParams={{ certId: certId as string }}
                    />
                </div>
            </div>
        );
    }

    // Level 3: List Concepts
    const concepts = await getConcepts(topicId as string);
    const topic = await prisma.topic.findUnique({
        where: { id: topicId as string },
        include: {
            certification: { select: { id: true, name: true } }
        }
    });

    return (
        <div className="flex flex-col h-full space-y-8">
            <div className="flex-none flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" asChild>
                        <Link href={`/admin/concepts?certId=${certId}`}>
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">Concepts: {topic?.name}</h1>
                        <p className="text-muted-foreground">{topic?.certification.name}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button asChild variant="outline">
                        <Link href={`/admin/concepts/bulk-add?certId=${certId}&topicId=${topicId}`}>
                            <Plus className="mr-2 h-4 w-4" />
                            Bulk Add Concepts
                        </Link>
                    </Button>
                    <Button asChild>
                        <Link href={`/admin/concepts/new?certId=${certId}&topicId=${topicId}`}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Concept
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
                <ConceptList concepts={concepts} />
            </div>
        </div>
    );
}
