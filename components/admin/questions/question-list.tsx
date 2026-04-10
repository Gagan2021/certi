"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Edit } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Question {
  id: string;
  question: string;
  difficulty: number;
  topic: {
    id: string;
    name: string;
    certification: {
      id: string;
      name: string;
    };
  };
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
  }>;
  concepts: Array<{
    concept: {
      id: string;
      name: string;
    };
  }>;
  _count: {
    questionAttempts: number;
  };
}

interface QuestionListProps {
  questions: Question[];
}

export function QuestionList({ questions }: QuestionListProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this question?")) return;

    setDeletingId(id);
    try {
      const response = await fetch(`/api/questions/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete");

      router.refresh();
    } catch (error) {
      console.error("Error deleting question:", error);
      alert("Failed to delete question");
    } finally {
      setDeletingId(null);
    }
  };

  const getDifficultyColor = (difficulty: number) => {
    if (difficulty <= 2) return "bg-green-500";
    if (difficulty <= 3) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getDifficultyLabel = (difficulty: number) => {
    const labels = ["", "Very Easy", "Easy", "Medium", "Hard", "Very Hard"];
    return labels[difficulty] || "Medium";
  };

  if (questions.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No questions found. Add your first question!
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {questions.map((question) => (
        <Card key={question.id}>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <CardTitle className="text-lg line-clamp-2">
                  {question.question}
                </CardTitle>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge className={getDifficultyColor(question.difficulty)}>
                    {getDifficultyLabel(question.difficulty)}
                  </Badge>
                  <Badge variant="outline">
                    {question.options.length} options
                  </Badge>
                  {question.concepts.length > 0 && (
                    <Badge variant="secondary">
                      {question.concepts.length} concept{question.concepts.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                  {question._count.questionAttempts > 0 && (
                    <Badge variant="outline">
                      {question._count.questionAttempts} attempt{question._count.questionAttempts > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(question.id)}
                  disabled={deletingId === question.id}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm font-semibold">Options:</p>
              <ul className="space-y-1">
                {question.options.map((option, index) => (
                  <li
                    key={option.id}
                    className={`text-sm flex items-center gap-2 ${
                      option.isCorrect ? "text-green-600 font-semibold" : ""
                    }`}
                  >
                    <span className="w-6">{String.fromCharCode(65 + index)}.</span>
                    <span>{option.text}</span>
                    {option.isCorrect && (
                      <Badge variant="outline" className="ml-2 text-xs bg-green-50">
                        ✓ Correct
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
              {question.options.filter(opt => opt.isCorrect).length > 1 && (
                <p className="text-xs text-muted-foreground mt-2">
                  ⚠️ Multiple correct answers
                </p>
              )}
              {question.concepts.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold mb-1">Concepts:</p>
                  <div className="flex flex-wrap gap-1">
                    {question.concepts.map((c) => (
                      <Badge key={c.concept.id} variant="secondary" className="text-xs">
                        {c.concept.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
