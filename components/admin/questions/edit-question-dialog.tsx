"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, X, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface QuestionOption {
  id?: string;
  text: string;
  isCorrect: boolean;
  order: number;
}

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
}

interface EditQuestionDialogProps {
  question: Question;
  certId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditQuestionDialog({
  question,
  certId,
  onClose,
  onSuccess,
}: EditQuestionDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [questionText, setQuestionText] = useState(question.question);
  const [difficulty, setDifficulty] = useState(question.difficulty.toString());
  const [explanation, setExplanation] = useState(question.explanation || "");
  const [options, setOptions] = useState<QuestionOption[]>(
    question.options.map(opt => ({
      id: opt.id,
      text: opt.text,
      isCorrect: opt.isCorrect,
      order: opt.order,
    }))
  );
  
  const allowMultipleCorrect = options.filter(opt => opt.isCorrect).length > 1;

  const addOption = () => {
    setOptions([
      ...options,
      {
        text: "",
        isCorrect: false,
        order: options.length,
      },
    ]);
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

  const setCorrectOption = (index: number) => {
    // For single correct mode
    setOptions(
      options.map((opt, i) => ({
        ...opt,
        isCorrect: i === index,
      }))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validation
      if (!questionText.trim()) {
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

      if (!options.some((opt) => opt.isCorrect)) {
        toast({
          title: "Validation Error",
          description: "At least one option must be marked as correct",
          variant: "destructive",
        });
        return;
      }

      if (options.some((opt) => !opt.text.trim())) {
        toast({
          title: "Validation Error",
          description: "All options must have text",
          variant: "destructive",
        });
        return;
      }

      // Prepare data
      const updateData = {
        question: questionText.trim(),
        difficulty: parseInt(difficulty),
        explanation: explanation.trim() || null,
        options: options.map((opt, index) => ({
          id: opt.id,
          text: opt.text.trim(),
          isCorrect: opt.isCorrect,
          order: index,
        })),
      };

      // Submit to API
      const response = await fetch(`/api/questions/${question.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update question");
      }

      toast({
        title: "Success!",
        description: "Question updated successfully",
      });

      onSuccess();
    } catch (error: any) {
      console.error("Error updating question:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update question",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Question</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label>Question Text *</Label>
            <Textarea
              placeholder="Enter the question text"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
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

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Answer Options *</Label>
              <Button type="button" variant="outline" size="sm" onClick={addOption}>
                <Plus className="h-4 w-4 mr-2" />
                Add Option
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {allowMultipleCorrect
                ? "Multiple correct answers detected - use checkboxes"
                : "Single correct answer - use radio buttons"}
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
                        onChange={() => setCorrectOption(index)}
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
                  Updating...
                </>
              ) : (
                "Update Question"
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
