"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateQuestions } from "@/app/admin/ai-generate/actions";
import { Loader2 } from "lucide-react";

interface AIGenerateFormProps {
  formData: {
    certifications: Array<{ id: string; name: string }>;
    topics: Array<{
      id: string;
      name: string;
      certificationId: string;
      certification: { id: string; name: string };
    }>;
    concepts: Array<{
      id: string;
      name: string;
      topicId: string;
      topic: { id: string; name: string };
    }>;
  };
}

export function AIGenerateForm({ formData }: AIGenerateFormProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCert, setSelectedCert] = useState<string>("");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedConcepts, setSelectedConcepts] = useState<string[]>([]);
  const [result, setResult] = useState<{ success: boolean; message: string; count?: number } | null>(null);

  const filteredTopics = formData.topics.filter(
    (t) => t.certificationId === selectedCert
  );

  // Update filtered concepts to show concepts for ALL selected topics
  const filteredConcepts = formData.concepts.filter(
    (c) => selectedTopics.includes(c.topicId)
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsGenerating(true);
    setResult(null);

    const formDataObj = new FormData(e.currentTarget);
    // Add all selected topics manually since FormData might only capture one if not handled
    formDataObj.delete("topicIds");
    selectedTopics.forEach(id => formDataObj.append("topicIds", id));

    // Add all selected concepts
    formDataObj.delete("conceptIds");
    selectedConcepts.forEach(id => formDataObj.append("conceptIds", id));

    const result = await generateQuestions(formDataObj);

    setResult(result);
    setIsGenerating(false);

    if (result.success) {
      // Don't fully reset, just clear messages
    }
  }

  const toggleTopic = (topicId: string) => {
    setSelectedTopics(prev =>
      prev.includes(topicId)
        ? prev.filter(id => id !== topicId)
        : [...prev, topicId]
    );
    // Clear concepts that belong to deselected topics
    if (selectedTopics.includes(topicId)) {
      const topicConcepts = formData.concepts.filter(c => c.topicId === topicId).map(c => c.id);
      setSelectedConcepts(prev => prev.filter(id => !topicConcepts.includes(id)));
    }
  };

  const toggleConcept = (conceptId: string) => {
    setSelectedConcepts(prev =>
      prev.includes(conceptId)
        ? prev.filter(id => id !== conceptId)
        : [...prev, conceptId]
    );
  };

  // Select All Helpers
  const selectAllTopics = () => setSelectedTopics(filteredTopics.map(t => t.id));
  const deselectAllTopics = () => setSelectedTopics([]);
  const selectAllConcepts = () => setSelectedConcepts(filteredConcepts.map(c => c.id));
  const deselectAllConcepts = () => setSelectedConcepts([]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generate Questions Using AI</CardTitle>
        <CardDescription>
          Use OpenAI GPT-4o-mini to generate multiple choice questions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="certificationId">Certification *</Label>
            <Select
              name="certificationId"
              value={selectedCert}
              onValueChange={(val) => {
                setSelectedCert(val);
                setSelectedTopics([]);
                setSelectedConcepts([]);
              }}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Select certification" />
              </SelectTrigger>
              <SelectContent>
                {formData.certifications.map((cert) => (
                  <SelectItem key={cert.id} value={cert.id}>
                    {cert.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Topics *</Label>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={selectAllTopics} disabled={!selectedCert}>All</Button>
                <Button type="button" variant="ghost" size="sm" onClick={deselectAllTopics} disabled={!selectedCert}>None</Button>
              </div>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
              {!selectedCert ? (
                <p className="text-sm text-muted-foreground">Select a certification first</p>
              ) : filteredTopics.length === 0 ? (
                <p className="text-sm text-muted-foreground">No topics available</p>
              ) : (
                filteredTopics.map((topic) => (
                  <label key={topic.id} className="flex items-center space-x-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                    <input
                      type="checkbox"
                      checked={selectedTopics.includes(topic.id)}
                      onChange={() => toggleTopic(topic.id)}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm">{topic.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Concepts (optional)</Label>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={selectAllConcepts} disabled={selectedTopics.length === 0}>All</Button>
                <Button type="button" variant="ghost" size="sm" onClick={deselectAllConcepts} disabled={selectedTopics.length === 0}>None</Button>
              </div>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
              {selectedTopics.length === 0 ? (
                <p className="text-sm text-muted-foreground">Select topics to see concepts</p>
              ) : filteredConcepts.length === 0 ? (
                <p className="text-sm text-muted-foreground">No concepts found for selected topics</p>
              ) : (
                filteredConcepts.map((concept) => (
                  <label key={concept.id} className="flex items-center space-x-2 cursor-pointer hover:bg-muted/50 p-1 rounded">
                    <input
                      type="checkbox"
                      checked={selectedConcepts.includes(concept.id)}
                      onChange={() => toggleConcept(concept.id)}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm">{concept.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="difficulty">Difficulty *</Label>
            <Select name="difficulty" defaultValue="3" required>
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

          <div className="space-y-2">
            <Label htmlFor="count">Number of Questions *</Label>
            <Input
              id="count"
              name="count"
              type="number"
              min="1"
              max="50"
              defaultValue="5"
              required
            />
            <p className="text-xs text-muted-foreground">Max 50 questions per batch</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Special Instructions (optional)</Label>
            <Textarea
              id="instructions"
              name="instructions"
              placeholder="e.g., Focus on practical scenarios, include AWS-specific terminology..."
              rows={4}
            />
          </div>

          {result && (
            <div
              className={`p-4 rounded-lg ${result.success
                  ? "bg-green-50 text-green-900 border border-green-200"
                  : "bg-red-50 text-red-900 border border-red-200"
                }`}
            >
              <p className="font-semibold">
                {result.success ? "✅ Success!" : "❌ Error"}
              </p>
              <p className="text-sm mt-2">{result.message}</p>
              {result.count !== undefined && result.count > 0 && (
                <p className="text-sm mt-2 font-medium">
                  Generated {result.count} question(s) successfully
                </p>
              )}
            </div>
          )}

          <Button type="submit" disabled={isGenerating || !selectedCert || selectedTopics.length === 0} className="w-full">
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Questions...
              </>
            ) : (
              "Generate Questions"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

