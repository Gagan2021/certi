"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2 } from "lucide-react";
import Link from "next/link";
import { deleteConcept } from "@/app/admin/concepts/actions";

interface Concept {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    difficulty: string | null;
    topic: {
        id: string;
        name: string;
        certification: {
            name: string;
        };
    };
    _count: {
        questions: number;
    };
}

interface ConceptListProps {
    concepts: Concept[];
}

export function ConceptList({ concepts }: ConceptListProps) {
    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this concept?")) {
            await deleteConcept(id);
            window.location.reload();
        }
    };

    if (concepts.length === 0) {
        return (
            <Card>
                <CardContent className="py-12 text-center">
                    <p className="text-muted-foreground">No concepts yet. Create your first one!</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {concepts.map((concept) => (
                <Card key={concept.id}>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-lg">{concept.name}</CardTitle>
                                <CardDescription className="line-clamp-2 mt-1">
                                    {concept.description || "No description"}
                                </CardDescription>
                            </div>
                            <Badge variant="outline">{concept.difficulty || "General"}</Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="text-xs text-muted-foreground bg-muted p-2 rounded">
                            <p className="font-semibold">{concept.topic.certification.name}</p>
                            <p>Topic: {concept.topic.name}</p>
                        </div>

                        <div className="text-sm">
                            {concept._count.questions} Questions linked
                        </div>

                        <div className="flex gap-2 pt-2">
                            <Button variant="outline" size="sm" className="w-full" asChild>
                                <Link href={`/admin/concepts/${concept.id}/edit`}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                </Link>
                            </Button>
                            <Button
                                variant="destructive"
                                size="sm"
                                className="w-full"
                                onClick={() => handleDelete(concept.id)}
                            >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
