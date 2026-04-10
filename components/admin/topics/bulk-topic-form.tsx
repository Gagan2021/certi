"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2 } from "lucide-react";
import { createBulkTopics } from "@/app/admin/topics/actions";

interface TopicInput {
  id: string;
  name: string;
  description: string;
}

interface BulkTopicFormProps {
  certificationId: string;
  certificationName: string;
}

export function BulkTopicForm({ certificationId, certificationName }: BulkTopicFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [topics, setTopics] = useState<TopicInput[]>([
    { id: crypto.randomUUID(), name: "", description: "" },
  ]);

  const addTopic = () => {
    setTopics([...topics, { id: crypto.randomUUID(), name: "", description: "" }]);
  };

  const removeTopic = (id: string) => {
    if (topics.length > 1) {
      setTopics(topics.filter((topic) => topic.id !== id));
    }
  };

  const updateTopic = (id: string, field: "name" | "description", value: string) => {
    setTopics(
      topics.map((topic) =>
        topic.id === id ? { ...topic, [field]: value } : topic
      )
    );
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    // Validate that all topics have names
    const validTopics = topics.filter((topic) => topic.name.trim() !== "");
    
    if (validTopics.length === 0) {
      alert("Please add at least one topic with a name");
      return;
    }

    setIsSubmitting(true);

    const result = await createBulkTopics(certificationId, validTopics);

    if (result.success) {
      router.push(`/admin/topics?certId=${certificationId}`);
      router.refresh();
    } else {
      alert(result.error || "Failed to create topics");
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Multiple Topics to {certificationName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {topics.map((topic, index) => (
              <Card key={topic.id} className="p-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Topic {index + 1}</h3>
                    {topics.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTopic(topic.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`name-${topic.id}`}>Name *</Label>
                    <Input
                      id={`name-${topic.id}`}
                      value={topic.name}
                      onChange={(e) => updateTopic(topic.id, "name", e.target.value)}
                      placeholder="e.g., VPC Networking"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`description-${topic.id}`}>Description</Label>
                    <Textarea
                      id={`description-${topic.id}`}
                      value={topic.description}
                      onChange={(e) => updateTopic(topic.id, "description", e.target.value)}
                      placeholder="Topic description..."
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
            onClick={addTopic}
            className="w-full"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Another Topic
          </Button>

          <div className="flex gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : `Create ${topics.length} Topic${topics.length > 1 ? 's' : ''}`}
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
