"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, X, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface QuestionFormProps {
  certifications: Array<{
    id: string;
    name: string;
    topics: Array<{
      id: string;
      name: string;
      concepts: Array<{
        id: string;
        name: string;
      }>;
    }>;
  }>;
}

export function QuestionForm({ certifications }: QuestionFormProps) {
  const [selectedCert, setSelectedCert] = useState<string>("");
  const [selectedTopic, setSelectedTopic] = useState<string>("");
  const [selectedConcepts, setSelectedConcepts] = useState<string[]>([]);
  const [question, setQuestion] = useState("");
  const [difficulty, setDifficulty] = useState("3");
  const [explanation, setExplanation] = useState("");
  const [options, setOptions] = useState([
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const selectedCertData = certifications.find((c) => c.id === selectedCert);
  const selectedTopicData = selectedCertData?.topics.find((t) => t.id === selectedTopic);

  const addOption = () => {
    setOptions([...options, { text: "", isCorrect: false }]);
  };

  const removeOption = (index: number) => {
    setOptions(options.filter((_, i) => i !== index));
  };

  const updateOption = (index: number, field: "text" | "isCorrect", value: string | boolean) => {
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], [field]: value };
    setOptions(newOptions);
  };

  const resetForm = () => {
    setSelectedCert("");
    setSelectedTopic("");
    setSelectedConcepts([]);
    setQuestion("");
    setDifficulty("3");
    setExplanation("");
    setOptions([
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validation
      if (!selectedCert || !selectedTopic || !question.trim()) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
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
        topicId: selectedTopic,
        difficulty: parseInt(difficulty),
        explanation: explanation.trim() || null,
        options: options.map(opt => ({
          text: opt.text.trim(),
          isCorrect: opt.isCorrect,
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

      const createdQuestion = await response.json();

      toast({
        title: "Success!",
        description: "Question created successfully",
      });

      // Reset form
      resetForm();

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
        <CardTitle>Question Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label>Certification *</Label>
            <Select value={selectedCert} onValueChange={setSelectedCert}>
              <SelectTrigger>
                <SelectValue placeholder="Select certification" />
              </SelectTrigger>
              <SelectContent>
                {certifications.map((cert) => (
                  <SelectItem key={cert.id} value={cert.id}>
                    {cert.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedCert && (
            <div className="space-y-2">
              <Label>Topic *</Label>
              <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                <SelectTrigger>
                  <SelectValue placeholder="Select topic" />
                </SelectTrigger>
                <SelectContent>
                  {selectedCertData?.topics.map((topic) => (
                    <SelectItem key={topic.id} value={topic.id}>
                      {topic.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {selectedTopic && selectedTopicData?.concepts && selectedTopicData.concepts.length > 0 && (
            <div className="space-y-2">
              <Label>Concepts (optional)</Label>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {selectedTopicData?.concepts.map((concept) => (
                  <label key={concept.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedConcepts.includes(concept.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedConcepts([...selectedConcepts, concept.id]);
                        } else {
                          setSelectedConcepts(selectedConcepts.filter((id) => id !== concept.id));
                        }
                      }}
                    />
                    <span className="text-sm">{concept.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Question *</Label>
            <Textarea 
              placeholder="Enter the question text" 
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required 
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
              <Label>Options *</Label>
              <Button type="button" variant="outline" size="sm" onClick={addOption}>
                <Plus className="h-4 w-4 mr-2" />
                Add Option
              </Button>
            </div>
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  placeholder={`Option ${index + 1}`}
                  value={option.text}
                  onChange={(e) => updateOption(index, "text", e.target.value)}
                  required
                />
                <label className="flex items-center space-x-2 whitespace-nowrap">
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
                  />
                  <span>Correct</span>
                </label>
                {options.length > 2 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeOption(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label>Explanation (optional)</Label>
            <Textarea 
              placeholder="Enter explanation for the correct answer" 
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Question...
              </>
            ) : (
              "Add Question"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

