"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { createBulkConcepts } from "@/app/admin/concepts/actions";

interface ConceptInput {
  id: string;
  name: string;
  description: string;
  difficulty: string;
}

interface BulkConceptFormProps {
  topicId: string;
  topicName: string;
  certId: string;
}

export function BulkConceptForm({ topicId, topicName, certId }: BulkConceptFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [concepts, setConcepts] = useState<ConceptInput[]>([
    { id: crypto.randomUUID(), name: "", description: "", difficulty: "medium" },
  ]);

  const addConcept = () => {
    setConcepts([...concepts, { id: crypto.randomUUID(), name: "", description: "", difficulty: "medium" }]);
  };

  const removeConcept = (id: string) => {
    if (concepts.length > 1) {
      setConcepts(concepts.filter((concept) => concept.id !== id));
    }
  };

  const updateConcept = (id: string, field: keyof ConceptInput, value: string) => {
    setConcepts(
      concepts.map((concept) =>
        concept.id === id ? { ...concept, [field]: value } : concept
      )
    );
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    // Validate that all concepts have names
    const validConcepts = concepts.filter((concept) => concept.name.trim() !== "");
    
    if (validConcepts.length === 0) {
      alert("Please add at least one concept with a name");
      return;
    }

    setIsSubmitting(true);

    const result = await createBulkConcepts(topicId, validConcepts);

    if (result.success) {
      router.push(`/admin/concepts?certId=${certId}&topicId=${topicId}`);
      router.refresh();
    } else {
      alert(result.error || "Failed to create concepts");
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Multiple Concepts to {topicName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {concepts.map((concept, index) => (
              <Card key={concept.id} className="p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Concept {index + 1}</h3>
                    {concepts.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeConcept(concept.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`name-${concept.id}`}>Name *</Label>
                    <Input
                      id={`name-${concept.id}`}
                      value={concept.name}
                      onChange={(e) => updateConcept(concept.id, "name", e.target.value)}
                      placeholder="e.g., IAM Policies"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`difficulty-${concept.id}`}>Difficulty</Label>
                    <Select
                      value={concept.difficulty}
                      onValueChange={(value) => updateConcept(concept.id, "difficulty", value)}
                    >
                      <SelectTrigger id={`difficulty-${concept.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`description-${concept.id}`}>Description</Label>
                    <Textarea
                      id={`description-${concept.id}`}
                      value={concept.description}
                      onChange={(e) => updateConcept(concept.id, "description", e.target.value)}
                      placeholder="Concept description..."
                      rows={3}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={addConcept}
            className="w-full"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Another Concept
          </Button>

          <div className="flex gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : `Create ${concepts.length} Concept${concepts.length > 1 ? 's' : ''}`}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
