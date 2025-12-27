"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import Link from "next/link";
import { deleteTopic, reorderTopic } from "@/app/admin/topics/actions";

interface Topic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  certification: {
    id: string;
    name: string;
  };
  _count: {
    concepts: number;
    questions: number;
  };
}

interface TopicListProps {
  topics: Topic[];
}

export function TopicList({ topics }: TopicListProps) {
  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this topic?")) {
      await deleteTopic(id);
      window.location.reload();
    }
  };

  const handleReorder = async (id: string, direction: "up" | "down") => {
    await reorderTopic(id, direction);
    window.location.reload();
  };

  if (topics.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No topics yet. Create your first one!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {topics.map((topic, index) => (
        <Card key={topic.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle>{topic.name}</CardTitle>
                <CardDescription className="mt-2">
                  {topic.certification.name} • {topic.description || "No description"}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleReorder(topic.id, "up")}
                  disabled={index === 0}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleReorder(topic.id, "down")}
                  disabled={index === topics.length - 1}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">
              <p>Order: {topic.order}</p>
              <p>{topic._count.concepts} Concepts</p>
              <p>{topic._count.questions} Questions</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/admin/topics/${topic.id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(topic.id)}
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

