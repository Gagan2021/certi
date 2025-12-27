"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { generateBlogsWithAI, generateCurriculumBlogs } from "@/lib/blog-actions";
import { Sparkles, Loader2, BookOpen, Layers } from "lucide-react";
import { useRouter } from "next/navigation";

interface AIBlogGeneratorFormProps {
  formData: {
    categories: Array<{ id: string; name: string; slug: string }>;
    certifications: Array<{ id: string; name: string }>;
    topics: Array<{ id: string; name: string; certificationId: string }>;
    concepts: Array<{ id: string; name: string; topicId: string }>;
  };
}

export function AIBlogGeneratorForm({ formData }: AIBlogGeneratorFormProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Simple Blog State
  const [categoryId, setCategoryId] = useState("");
  const [count, setCount] = useState("5");
  const [customPrompt, setCustomPrompt] = useState("");

  // Curriculum State
  const [selectedCert, setSelectedCert] = useState("");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedConcepts, setSelectedConcepts] = useState<string[]>([]);
  const [curriculumPrompt, setCurriculumPrompt] = useState("");

  // Helpers
  const filteredTopics = formData.topics.filter(t => t.certificationId === selectedCert);
  const filteredConcepts = formData.concepts.filter(c => selectedTopics.includes(c.topicId));

  const toggleTopic = (id: string) => {
    setSelectedTopics(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]);
    // Clear concepts for deselected topics
    if (selectedTopics.includes(id)) {
      const topicConceptIds = formData.concepts.filter(c => c.topicId === id).map(c => c.id);
      setSelectedConcepts(prev => prev.filter(c => !topicConceptIds.includes(c)));
    }
  };

  const toggleConcept = (id: string) => setSelectedConcepts(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);

  const selectAllTopics = () => setSelectedTopics(filteredTopics.map(t => t.id));
  const deselectAllTopics = () => setSelectedTopics([]);
  const selectAllConcepts = () => setSelectedConcepts(filteredConcepts.map(c => c.id));
  const deselectAllConcepts = () => setSelectedConcepts([]);

  async function handleSimpleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsGenerating(true);
    setMessage(null);
    try {
      const result = await generateBlogsWithAI(categoryId, parseInt(count) || 5, customPrompt);
      if (result.success) {
        setMessage({ type: "success", text: result.message || `Generated ${result.blogs?.length} blogs!` });
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error || "Failed" });
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCurriculumSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCert || selectedTopics.length === 0) {
      setMessage({ type: "error", text: "Please select a certification and at least one topic." });
      return;
    }

    setIsGenerating(true);
    setMessage(null);
    try {
      // Create FormData to send to server action
      const data = new FormData();
      data.append("certificationId", selectedCert);
      selectedTopics.forEach(id => data.append("topicIds", id));
      selectedConcepts.forEach(id => data.append("conceptIds", id));
      data.append("instructions", curriculumPrompt);

      const result = await generateCurriculumBlogs(data);

      if (result.success) {
        setMessage({ type: "success", text: result.message || "Content generated successfully!" });
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error || "Failed" });
      }
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Content Generator</CardTitle>
        <CardDescription>Generate blogs or structured course content</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="curriculum">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="simple">
              <Sparkles className="mr-2 h-4 w-4" />
              Quick Blog Generator
            </TabsTrigger>
            <TabsTrigger value="curriculum">
              <BookOpen className="mr-2 h-4 w-4" />
              Course Curriculum Generator
            </TabsTrigger>
          </TabsList>

          <TabsContent value="simple">
            <form onSubmit={handleSimpleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId} required>
                  <SelectTrigger><SelectValue placeholder="Select Category" /></SelectTrigger>
                  <SelectContent>
                    {formData.categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Count</Label>
                <Input type="number" min="1" max="10" value={count} onChange={e => setCount(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label>Custom Instructions</Label>
                <Textarea value={customPrompt} onChange={e => setCustomPrompt(e.target.value)} rows={4} />
              </div>
              <Button type="submit" disabled={isGenerating || !categoryId} className="w-full">
                {isGenerating ? <Loader2 className="animate-spin mr-2" /> : "Generate Blogs"}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="curriculum">
            <form onSubmit={handleCurriculumSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label>Certification</Label>
                <Select value={selectedCert} onValueChange={val => { setSelectedCert(val); setSelectedTopics([]); setSelectedConcepts([]); }}>
                  <SelectTrigger><SelectValue placeholder="Select Certification" /></SelectTrigger>
                  <SelectContent>
                    {formData.certifications.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label>Topics</Label>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={selectAllTopics} disabled={!selectedCert}>All</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={deselectAllTopics} disabled={!selectedCert}>None</Button>
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-1">
                  {!selectedCert && <p className="text-muted-foreground text-sm">Select certification first</p>}
                  {filteredTopics.map(t => (
                    <label key={t.id} className="flex items-center gap-2 hover:bg-muted/50 p-1 rounded cursor-pointer">
                      <input type="checkbox" checked={selectedTopics.includes(t.id)} onChange={() => toggleTopic(t.id)} className="rounded" />
                      <span className="text-sm">{t.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <Label>Concepts (Optional)</Label>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" size="sm" onClick={selectAllConcepts} disabled={selectedTopics.length === 0}>All</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={deselectAllConcepts} disabled={selectedTopics.length === 0}>None</Button>
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto border rounded p-2 space-y-1">
                  {selectedTopics.length === 0 && <p className="text-muted-foreground text-sm">Select topics first</p>}
                  {filteredConcepts.map(c => (
                    <label key={c.id} className="flex items-center gap-2 hover:bg-muted/50 p-1 rounded cursor-pointer">
                      <input type="checkbox" checked={selectedConcepts.includes(c.id)} onChange={() => toggleConcept(c.id)} className="rounded" />
                      <span className="text-sm">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Special Instructions</Label>
                <Textarea
                  value={curriculumPrompt}
                  onChange={e => setCurriculumPrompt(e.target.value)}
                  rows={4}
                  placeholder="e.g. Use a friendly, interactive tone. Focus on practical examples over theory."
                />
              </div>

              <Button type="submit" disabled={isGenerating || !selectedCert || selectedTopics.length === 0} className="w-full">
                {isGenerating ? <Loader2 className="animate-spin mr-2" /> : "Generate Course Content"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        {message && (
          <div className={`mt-4 p-4 rounded ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message.text}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

