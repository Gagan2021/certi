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
import { Plus, X, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface Concept {
  id: string;
  name: string;
  difficulty: string | null;
}

interface QuestionFormProps {
  topicId: string;
  topicName: string;
  certId: string;
  concepts: Concept[];
}

export function QuestionForm({ topicId, topicName, certId, concepts }: QuestionFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  
  const [question, setQuestion] = useState("");
  const [difficulty, setDifficulty] = useState("3");
  const [explanation, setExplanation] = useState("");
  const [selectedConcepts, setSelectedConcepts] = useState<string[]>([]);
  const [allowMultipleCorrect, setAllowMultipleCorrect] = useState(false);
  const [options, setOptions] = useState([
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addOption = () => {
    setOptions([...options, { text: "", isCorrect: false }]);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, field: "text" | "isCorrect", value: string | boolean) => {
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], [field]: value };
    setOptions(newOptions);
  };

  const resetForm = () => {
    setQuestion("");
    setDifficulty("3");
    setExplanation("");
    setSelectedConcepts([]);
    setAllowMultipleCorrect(false);
    setOptions([
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validation
      if (!question.trim()) {
        toast({
          title: "Validation Error",
          description: "Question text is required",
          variant: "destructive",
        });
        return;
      }

      if (options.length < 2) {
        toast({
          title: "Validation Error",
          description: "At least 2 options are required",
          variant: "destructive",
        });
        return;
      }

      if (!options.some(opt => opt.isCorrect)) {
        toast({
          title: "Validation Error",
          description: "At least one option must be marked as correct",
          variant: "destructive",
        });
        return;
      }

      if (options.some(opt => !opt.text.trim())) {
        toast({
          title: "Validation Error",
          description: "All options must have text",
          variant: "destructive",
        });
        return;
      }

      // Prepare data
      const questionData = {
        question: question.trim(),
        topicId: topicId,
        difficulty: parseInt(difficulty),
        explanation: explanation.trim() || null,
        options: options.map((opt, index) => ({
          text: opt.text.trim(),
          isCorrect: opt.isCorrect,
          order: index,
        })),
        conceptIds: selectedConcepts,
      };

      // Submit to API
      const response = await fetch("/api/questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(questionData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create question");
      }

      toast({
        title: "Success!",
        description: "Question created successfully",
      });

      // Reset form
      resetForm();
      
      // Optionally redirect back to list
      // router.push(`/admin/questions?certId=${certId}&topicId=${topicId}`);
      // router.refresh();

    } catch (error: any) {
      console.error("Error creating question:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create question",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Question Details for {topicName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label>Question Text *</Label>
            <Textarea 
              placeholder="Enter the question text" 
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label>Difficulty *</Label>
            <Select value={difficulty} onValueChange={setDifficulty}>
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
              <p className="text-sm text-muted-foreground">
                Select concepts that this question covers
              </p>
              <div className="border rounded-md p-4 space-y-3 max-h-48 overflow-y-auto">
                {concepts.map((concept) => (
                  <div key={concept.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={concept.id}
                      checked={selectedConcepts.includes(concept.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedConcepts([...selectedConcepts, concept.id]);
                        } else {
                          setSelectedConcepts(selectedConcepts.filter((id) => id !== concept.id));
                        }
                      }}
                    />
                    <label
                      htmlFor={concept.id}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {concept.name}
                      {concept.difficulty && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({concept.difficulty})
                        </span>
                      )}
                    </label>
                  </div>
                ))}
              </div>
              {selectedConcepts.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {selectedConcepts.length} concept{selectedConcepts.length > 1 ? 's' : ''} selected
                </p>
              )}
            </div>
          )}

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Answer Options *</Label>
              <div className="flex items-center gap-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <Checkbox
                    checked={allowMultipleCorrect}
                    onCheckedChange={(checked) => {
                      setAllowMultipleCorrect(checked as boolean);
                      // Reset all correct answers when switching modes
                      if (!checked) {
                        setOptions(options.map(opt => ({ ...opt, isCorrect: false })));
                      }
                    }}
                  />
                  <span className="text-sm font-medium">Allow Multiple Correct Answers</span>
                </label>
                <Button type="button" variant="outline" size="sm" onClick={addOption}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Option
                </Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              {allowMultipleCorrect 
                ? "Select all correct answers (multiple allowed)" 
                : "Select one correct answer (single choice)"}
            </p>
            {options.map((option, index) => (
              <div key={index} className="flex items-start gap-2">
                <div className="flex-1">
                  <Input
                    placeholder={`Option ${String.fromCharCode(65 + index)}`}
                    value={option.text}
                    onChange={(e) => updateOption(index, "text", e.target.value)}
                    required
                  />
                </div>
                <div className="flex items-center gap-2">
                  {allowMultipleCorrect ? (
                    <label className="flex items-center space-x-2 whitespace-nowrap cursor-pointer">
                      <Checkbox
                        checked={option.isCorrect}
                        onCheckedChange={(checked) => {
                          updateOption(index, "isCorrect", checked as boolean);
                        }}
                      />
                      <span className="text-sm">Correct</span>
                    </label>
                  ) : (
                    <label className="flex items-center space-x-2 whitespace-nowrap cursor-pointer">
                      <input
                        type="radio"
                        name="correct"
                        checked={option.isCorrect}
                        onChange={() => {
                          setOptions(options.map((opt, i) => ({
                            ...opt,
                            isCorrect: i === index,
                          })));
                        }}
                        className="cursor-pointer"
                      />
                      <span className="text-sm">Correct</span>
                    </label>
                  )}
                  {options.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeOption(index)}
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
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              rows={4}
            />
          </div>

          <div className="flex gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Question...
                </>
              ) : (
                "Add Question"
              )}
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
