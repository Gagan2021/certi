import { ConceptForm } from "@/components/admin/concepts/concept-form";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

async function getTopics() {
    return await prisma.topic.findMany({
        orderBy: { name: "asc" },
        select: {
            id: true,
            name: true,
            certification: {
                select: {
                    id: true,
                    name: true
                }
            }
        },
    });
}

interface Props {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function NewConceptPage({ searchParams }: Props) {
    const { certId, topicId } = await searchParams;
    const topics = await getTopics();

    // Get topic and cert names if provided
    let topicName = null;
    let certName = null;
    if (topicId) {
        const topic = await prisma.topic.findUnique({
            where: { id: topicId as string },
            select: {
                name: true,
                certification: { select: { name: true } }
            }
        });
        topicName = topic?.name;
        certName = topic?.certification.name;
    }

    return (
        <div className="space-y-8">
            <div className="flex items-center gap-4">
                {certId && topicId && (
                    <Button variant="outline" size="icon" asChild>
                        <Link href={`/admin/concepts?certId=${certId}&topicId=${topicId}`}>
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                    </Button>
                )}
                <div>
                    <h1 className="text-3xl font-bold">Add New Concept</h1>
                    <p className="text-muted-foreground">
                        {topicName ? `Create a new concept for ${topicName} (${certName})` : "Create a new concept for a topic"}
                    </p>
                </div>
            </div>
            <ConceptForm topics={topics} preSelectedTopicId={topicId as string | undefined} />
        </div>
    );
}
