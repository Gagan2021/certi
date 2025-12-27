"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";

interface Certification {
  id: string;
  name: string;
}

interface GeneratedTopic {
  id: string;
  name: string;
  description?: string;
  concepts: Array<{
    id: string;
    name: string;
  }>;
}

export default function GenerateTopicsPage() {
  const { toast } = useToast();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [selectedCert, setSelectedCert] = useState<string>("");
  const [topicCount, setTopicCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedTopics, setGeneratedTopics] = useState<GeneratedTopic[]>([]);

  // Fetch certifications
  useEffect(() => {
    const fetchCertifications = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/certifications");
        const data = await res.json();
        setCertifications(data.certifications || data || []);
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to fetch certifications",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCertifications();
  }, [toast]);

  const handleGenerateTopics = async () => {
    if (!selectedCert) {
      toast({
        title: "Error",
        description: "Please select a certification",
        variant: "destructive",
      });
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/topics/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificationId: selectedCert,
          count: topicCount,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to generate topics");
      }

      const data = await res.json();
      setGeneratedTopics(data.topics);

      toast({
        title: "Success",
        description: `Generated ${data.topics.length} topics with concepts!`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate topics",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">AI Topic Generator</h1>
        <p className="text-muted-foreground">
          Automatically generate topics and concepts for certifications using AI
        </p>
      </div>

      {/* Generation Form */}
      <Card>
        <CardHeader>
          <CardTitle>Generate Topics</CardTitle>
          <CardDescription>
            Select a certification and let AI generate relevant topics and concepts
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="cert-select">Select Certification</Label>
            <Select value={selectedCert} onValueChange={setSelectedCert}>
              <SelectTrigger id="cert-select">
                <SelectValue placeholder="Choose a certification..." />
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

          <div className="space-y-2">
            <Label htmlFor="topic-count">
              Number of Topics: <span className="font-bold">{topicCount}</span>
            </Label>
            <Slider
              id="topic-count"
              min={1}
              max={20}
              step={1}
              value={[topicCount]}
              onValueChange={(v) => setTopicCount(v[0])}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground">
              Generate between 1 and 20 topics
            </p>
          </div>

          <Button
            onClick={handleGenerateTopics}
            disabled={!selectedCert || generating}
            className="w-full"
            size="lg"
          >
            {generating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Topics...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate Topics with AI
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Generated Topics Preview */}
      {generatedTopics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              Generated Topics
            </CardTitle>
            <CardDescription>
              {generatedTopics.length} topics created successfully
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {generatedTopics.map((topic, index) => (
                <div
                  key={topic.id}
                  className="p-4 border rounded-lg bg-muted/50 hover:bg-muted transition"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">
                        {index + 1}. {topic.name}
                      </h3>
                      {topic.description && (
                        <p className="text-sm text-muted-foreground mt-1">
                          {topic.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {topic.concepts && topic.concepts.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">
                        Concepts ({topic.concepts.length}):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {topic.concepts.map((concept) => (
                          <span
                            key={concept.id}
                            className="inline-block px-2 py-1 bg-primary/10 text-primary text-xs rounded"
                          >
                            {concept.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg flex gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-green-900 dark:text-green-100">
                  Topics Created Successfully
                </p>
                <p className="text-sm text-green-800 dark:text-green-200 mt-1">
                  All topics and concepts have been added to your certification. You can now add
                  questions to these topics.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-900 dark:text-blue-100">
                How AI Topic Generation Works
              </p>
              <ul className="text-sm text-blue-800 dark:text-blue-200 mt-2 space-y-1 list-disc list-inside">
                <li>AI analyzes the certification requirements and exam patterns</li>
                <li>Generates relevant topics covering all important areas</li>
                <li>Creates concepts for each topic to structure learning</li>
                <li>Topics are organized in a logical learning progression</li>
                <li>You can then add questions to each topic</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
