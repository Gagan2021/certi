import { ConceptForm } from "@/components/admin/concepts/concept-form";
import { prisma } from "@/lib/prisma";

async function getTopics() {
    return await prisma.topic.findMany({
        orderBy: { name: "asc" },
        select: {
            id: true,
            name: true,
            certification: {
                select: {
                    name: true
                }
            }
        },
    });
}

export default async function NewConceptPage() {
    const topics = await getTopics();

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold">Add New Concept</h1>
                <p className="text-muted-foreground">Create a new concept for a topic</p>
            </div>
            <ConceptForm topics={topics} />
        </div>
    );
}
