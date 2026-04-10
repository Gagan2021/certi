"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, X, Trash2, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface Concept {
  id: string;
  name: string;
  difficulty: string | null;
}

interface QuestionOption {
  text: string;
  isCorrect: boolean;
}

interface QuestionInput {
  id: string;
  question: string;
  difficulty: string;
  explanation: string;
  options: QuestionOption[];
  conceptIds: string[];
  allowMultipleCorrect: boolean;
}

interface BulkQuestionFormProps {
  topicId: string;
  topicName: string;
  certId: string;
  concepts: Concept[];
}

export function BulkQuestionForm({ topicId, topicName, certId, concepts }: BulkQuestionFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  
  const [questions, setQuestions] = useState<QuestionInput[]>([
    {
      id: crypto.randomUUID(),
      question: "",
      difficulty: "3",
      explanation: "",
      options: [
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
        { text: "", isCorrect: false },
      ],
      conceptIds: [],
      allowMultipleCorrect: false,
    },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: crypto.randomUUID(),
        question: "",
        difficulty: "3",
        explanation: "",
        options: [
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
          { text: "", isCorrect: false },
        ],
        conceptIds: [],
        allowMultipleCorrect: false,
      },
    ]);
  };

  const removeQuestion = (id: string) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((q) => q.id !== id));
    }
  };

  const updateQuestion = (id: string, field: keyof QuestionInput, value: any) => {
    setQuestions(
      questions.map((q) => (q.id === id ? { ...q, [field]: value } : q))
    );
  };

  const addOption = (questionId: string) => {
    setQuestions(
      questions.map((q) =>
        q.id === questionId
          ? { ...q, options: [...q.options, { text: "", isCorrect: false }] }
          : q
      )
    );
  };

  const removeOption = (questionId: string, optionIndex: number) => {
    setQuestions(
      questions.map((q) =>
        q.id === questionId && q.options.length > 2
          ? { ...q, options: q.options.filter((_, i) => i !== optionIndex) }
          : q
      )
    );
  };

  const updateOption = (
    questionId: string,
    optionIndex: number,
    field: "text" | "isCorrect",
    value: string | boolean
  ) => {
    setQuestions(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        const newOptions = [...q.options];
        newOptions[optionIndex] = { ...newOptions[optionIndex], [field]: value };
        return { ...q, options: newOptions };
      })
    );
  };

  const setCorrectOption = (questionId: string, optionIndex: number) => {
    setQuestions(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        // Only for single correct mode
        if (q.allowMultipleCorrect) return q;
        return {
          ...q,
          options: q.options.map((opt, i) => ({
            ...opt,
            isCorrect: i === optionIndex,
          })),
        };
      })
    );
  };

  const toggleCorrectOption = (questionId: string, optionIndex: number) => {
    setQuestions(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        // Only for multiple correct mode
        if (!q.allowMultipleCorrect) return q;
        const newOptions = [...q.options];
        newOptions[optionIndex] = {
          ...newOptions[optionIndex],
          isCorrect: !newOptions[optionIndex].isCorrect,
        };
        return { ...q, options: newOptions };
      })
    );
  };

  const toggleMultipleCorrect = (questionId: string) => {
    setQuestions(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        // Reset all correct answers when switching modes
        const newAllowMultiple = !q.allowMultipleCorrect;
        return {
          ...q,
          allowMultipleCorrect: newAllowMultiple,
          options: newAllowMultiple ? q.options : q.options.map(opt => ({ ...opt, isCorrect: false })),
        };
      })
    );
  };

  const toggleConcept = (questionId: string, conceptId: string) => {
    setQuestions(
      questions.map((q) => {
        if (q.id !== questionId) return q;
        const conceptIds = q.conceptIds.includes(conceptId)
          ? q.conceptIds.filter((id) => id !== conceptId)
          : [...q.conceptIds, conceptId];
        return { ...q, conceptIds };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate all questions
      const validQuestions = questions.filter((q) => q.question.trim() !== "");

      if (validQuestions.length === 0) {
        toast({
          title: "Validation Error",
          description: "Please add at least one question with text",
          variant: "destructive",
        });
        return;
      }

      // Validate each question
      for (let i = 0; i < validQuestions.length; i++) {
        const q = validQuestions[i];
        
        if (q.options.length < 2) {
          toast({
            title: "Validation Error",
            description: `Question ${i + 1}: At least 2 options are required`,
            variant: "destructive",
          });
          return;
        }

        if (!q.options.some((opt) => opt.isCorrect)) {
          toast({
            title: "Validation Error",
            description: `Question ${i + 1}: At least one option must be marked as correct`,
            variant: "destructive",
          });
          return;
        }

        if (q.options.some((opt) => !opt.text.trim())) {
          toast({
            title: "Validation Error",
            description: `Question ${i + 1}: All options must have text`,
            variant: "destructive",
          });
          return;
        }
      }

      // Prepare data for API
      const questionsData = validQuestions.map((q) => ({
        question: q.question.trim(),
        topicId: topicId,
        difficulty: parseInt(q.difficulty),
        explanation: q.explanation.trim() || null,
        options: q.options.map((opt, index) => ({
          text: opt.text.trim(),
          isCorrect: opt.isCorrect,
          order: index,
        })),
        conceptIds: q.conceptIds,
      }));

      // Submit to API
      const response = await fetch("/api/questions/bulk-create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ questions: questionsData }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create questions");
      }

      toast({
        title: "Success!",
        description: `${validQuestions.length} question${validQuestions.length > 1 ? 's' : ''} created successfully`,
      });

      // Redirect back to list
      router.push(`/admin/questions?certId=${certId}&topicId=${topicId}`);
      router.refresh();

    } catch (error: any) {
      console.error("Error creating questions:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create questions",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Multiple Questions to {topicName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-6">
            {questions.map((question, qIndex) => (
              <Card key={question.id} className="p-4 border-2">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Question {qIndex + 1}</h3>
                    {questions.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeQuestion(question.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Question Text *</Label>
                    <Textarea
                      placeholder="Enter the question text"
                      value={question.question}
                      onChange={(e) =>
                        updateQuestion(question.id, "question", e.target.value)
                      }
                      required
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Difficulty *</Label>
                    <Select
                      value={question.difficulty}
                      onValueChange={(value) =>
                        updateQuestion(question.id, "difficulty", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 - Very Easy</SelectItem>
                        <SelectItem value="2">2 - Easy</SelectItem>
                        <SelectItem value="3">3 - Medium</SelectItem>
                        <SelectItem value="4">4 - Hard</SelectItem>
                        <SelectItem value="5">5 - Very Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {concepts.length > 0 && (
                    <div className="space-y-2">
                      <Label>Concepts (Optional)</Label>
                      <div className="border rounded-md p-3 space-y-2 max-h-32 overflow-y-auto">
                        {concepts.map((concept) => (
                          <div key={concept.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`${question.id}-${concept.id}`}
                              checked={question.conceptIds.includes(concept.id)}
                              onCheckedChange={() =>
                                toggleConcept(question.id, concept.id)
                              }
                            />
                            <label
                              htmlFor={`${question.id}-${concept.id}`}
                              className="text-sm cursor-pointer"
                            >
                              {concept.name}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Options *</Label>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <Checkbox
                            checked={question.allowMultipleCorrect}
                            onCheckedChange={() => toggleMultipleCorrect(question.id)}
                          />
                          <span className="text-xs">Multiple Correct</span>
                        </label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => addOption(question.id)}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {question.allowMultipleCorrect 
                        ? "Select all correct answers" 
                        : "Select one correct answer"}
                    </p>
                    {question.options.map((option, oIndex) => (
                      <div key={oIndex} className="flex items-start gap-2">
                        <Input
                          placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                          value={option.text}
                          onChange={(e) =>
                            updateOption(question.id, oIndex, "text", e.target.value)
                          }
                          required
                        />
                        <div className="flex items-center gap-2">
                          {question.allowMultipleCorrect ? (
                            <label className="flex items-center space-x-1 whitespace-nowrap cursor-pointer">
                              <Checkbox
                                checked={option.isCorrect}
                                onCheckedChange={() => toggleCorrectOption(question.id, oIndex)}
                              />
                              <span className="text-sm">Correct</span>
                            </label>
                          ) : (
                            <label className="flex items-center space-x-1 whitespace-nowrap cursor-pointer">
                              <input
                                type="radio"
                                name={`correct-${question.id}`}
                                checked={option.isCorrect}
                                onChange={() => setCorrectOption(question.id, oIndex)}
                                className="cursor-pointer"
                              />
                              <span className="text-sm">Correct</span>
                            </label>
                          )}
                          {question.options.length > 2 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeOption(question.id, oIndex)}
                            >
                              <X className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <Label>Explanation (Optional)</Label>
                    <Textarea
                      placeholder="Enter explanation for the correct answer"
                      value={question.explanation}
                      onChange={(e) =>
                        updateQuestion(question.id, "explanation", e.target.value)
                      }
                      rows={2}
                    />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={addQuestion}
            className="w-full"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Another Question
          </Button>

          <div className="flex gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Questions...
                </>
              ) : (
                `Create ${questions.length} Question${questions.length > 1 ? "s" : ""}`
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
