"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Edit, ChevronDown, ChevronUp } from "lucide-react";
import { EditQuestionDialog } from "./edit-question-dialog";

interface Question {
  id: string;
  question: string;
  difficulty: number;
  explanation: string | null;
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
    order: number;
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

interface Topic {
  id: string;
  name: string;
  questions: Question[];
}

interface Certification {
  id: string;
  name: string;
  topics: Topic[];
}

interface ViewQuestionsListProps {
  certification: Certification;
  certId: string;
}

export function ViewQuestionsList({ certification, certId }: ViewQuestionsListProps) {
  const router = useRouter();
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  const toggleTopic = (topicId: string) => {
    const newExpanded = new Set(expandedTopics);
    if (newExpanded.has(topicId)) {
      newExpanded.delete(topicId);
    } else {
      newExpanded.add(topicId);
    }
    setExpandedTopics(newExpanded);
  };

  const handleDelete = async (questionId: string) => {
    if (!confirm("Are you sure you want to delete this question?")) return;

    setDeletingId(questionId);
    try {
      const response = await fetch(`/api/questions/${questionId}`, {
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

  const totalQuestions = certification.topics.reduce(
    (sum, topic) => sum + topic.questions.length,
    0
  );

  if (totalQuestions === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No questions found for this certification.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Questions</p>
              <p className="text-2xl font-bold">{totalQuestions}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Topics</p>
              <p className="text-2xl font-bold">{certification.topics.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {certification.topics.map((topic) => {
        const isExpanded = expandedTopics.has(topic.id);
        const hasQuestions = topic.questions.length > 0;

        return (
          <Card key={topic.id} className="overflow-hidden">
            <CardHeader
              className={`cursor-pointer hover:bg-slate-50 transition-colors ${
                !hasQuestions ? "opacity-50" : ""
              }`}
              onClick={() => hasQuestions && toggleTopic(topic.id)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {hasQuestions && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTopic(topic.id);
                      }}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                  <div>
                    <CardTitle className="text-lg">{topic.name}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {topic.questions.length} question{topic.questions.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary">{topic.questions.length}</Badge>
              </div>
            </CardHeader>

            {isExpanded && hasQuestions && (
              <CardContent className="pt-0 space-y-4">
                {topic.questions.map((question, index) => (
                  <Card key={question.id} className="border-l-4 border-l-blue-500">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              Q{index + 1}
                            </Badge>
                            <Badge className={getDifficultyColor(question.difficulty)}>
                              {getDifficultyLabel(question.difficulty)}
                            </Badge>
                            {question.options.filter((opt) => opt.isCorrect).length > 1 && (
                              <Badge variant="secondary" className="text-xs">
                                Multiple Correct
                              </Badge>
                            )}
                            {question._count.questionAttempts > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {question._count.questionAttempts} attempt
                                {question._count.questionAttempts > 1 ? "s" : ""}
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-base font-medium">
                            {question.question}
                          </CardTitle>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingQuestion(question)}
                          >
                            <Edit className="h-4 w-4 text-blue-500" />
                          </Button>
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
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-semibold mb-2">Options:</p>
                          <ul className="space-y-1">
                            {question.options.map((option, optIndex) => (
                              <li
                                key={option.id}
                                className={`text-sm flex items-center gap-2 ${
                                  option.isCorrect ? "text-green-600 font-semibold" : ""
                                }`}
                              >
                                <span className="w-6">
                                  {String.fromCharCode(65 + optIndex)}.
                                </span>
                                <span className="flex-1">{option.text}</span>
                                {option.isCorrect && (
                                  <Badge
                                    variant="outline"
                                    className="ml-2 text-xs bg-green-50"
                                  >
                                    ✓ Correct
                                  </Badge>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {question.explanation && (
                          <div className="pt-2 border-t">
                            <p className="text-sm font-semibold mb-1">Explanation:</p>
                            <p className="text-sm text-muted-foreground">
                              {question.explanation}
                            </p>
                          </div>
                        )}

                        {question.concepts.length > 0 && (
                          <div className="pt-2 border-t">
                            <p className="text-sm font-semibold mb-1">Concepts:</p>
                            <div className="flex flex-wrap gap-1">
                              {question.concepts.map((c) => (
                                <Badge
                                  key={c.concept.id}
                                  variant="secondary"
                                  className="text-xs"
                                >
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
              </CardContent>
            )}
          </Card>
        );
      })}

      {editingQuestion && (
        <EditQuestionDialog
          question={editingQuestion}
          certId={certId}
          onClose={() => setEditingQuestion(null)}
          onSuccess={() => {
            setEditingQuestion(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
