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
import { Loader2, Trash2, Plus, Clock, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Certification {
  id: string;
  name: string;
  _count?: {
    mockTests: number;
  };
}

interface MockTest {
  id: string;
  name: string;
  description?: string;
  totalQuestions: number;
  timeLimit?: number;
  difficulty: string;
  createdAt: string;
}

export default function MockTestsPage() {
  const { toast } = useToast();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [selectedCert, setSelectedCert] = useState<string>("");
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [totalQuestions, setTotalQuestions] = useState(50);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard" | "expert">("medium");
  const [mockTestName, setMockTestName] = useState("");
  const [source, setSource] = useState<"ai" | "bank">("ai");

  // Fetch certifications
  useEffect(() => {
    const fetchCertifications = async () => {
      try {
        const res = await fetch("/api/certifications");
        const data = await res.json();
        setCertifications(data.certifications || data || []);
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to fetch certifications",
          variant: "destructive",
        });
      }
    };

    fetchCertifications();
  }, [toast]);

  // Fetch mock tests when certification changes
  useEffect(() => {
    if (!selectedCert) return;

    const fetchMockTests = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/mock-tests?certificationId=${selectedCert}`);
        const data = await res.json();
        setMockTests(Array.isArray(data) ? data : data.mockTests || []);
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to fetch mock tests",
          variant: "destructive",
        });
        setMockTests([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMockTests();
  }, [selectedCert, toast]);

  const handleGenerateMockTest = async () => {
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
      const endpoint = source === "ai"
        ? "/api/mock-tests/generate-ai"
        : "/api/mock-tests/generate";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificationId: selectedCert,
          totalQuestions,
          difficulty,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to generate mock test");
      }

      const data = await res.json();
      setMockTests([data.mockTest, ...mockTests]);
      setMockTestName("");
      setTotalQuestions(50);
      setDifficulty("medium");

      toast({
        title: "Success",
        description: `Mock test "${data.name || data.mockTest.name}" generated successfully!`,
      });

      // Update certification count
      setCertifications(prev => prev.map(c =>
        c.id === selectedCert
          ? { ...c, _count: { mockTests: (c._count?.mockTests || 0) + 1 } }
          : c
      ));
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate mock test",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteMockTest = async (id: string) => {
    if (!confirm("Are you sure you want to delete this mock test?")) return;

    try {
      const res = await fetch(`/api/mock-tests/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete");

      setMockTests(mockTests.filter((t) => t.id !== id));
      toast({
        title: "Success",
        description: "Mock test deleted successfully",
      });

      // Update certification count
      if (selectedCert) {
        setCertifications(prev => prev.map(c =>
          c.id === selectedCert
            ? { ...c, _count: { mockTests: Math.max(0, (c._count?.mockTests || 0) - 1) } }
            : c
        ));
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete mock test",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none">
        <h1 className="text-3xl font-bold">Mock Tests</h1>
        <p className="text-muted-foreground">Generate and manage mock tests for certifications</p>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar space-y-8">


        {/* Generation Form */}
        <Card>
          <CardHeader>
            <CardTitle>Generate New Mock Test</CardTitle>
            <CardDescription>AI-powered mock test generation with balanced difficulty</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs defaultValue="ai" onValueChange={(v) => setSource(v as "ai" | "bank")}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="ai">Generate New Questions (AI)</TabsTrigger>
                <TabsTrigger value="bank">From Question Bank</TabsTrigger>
              </TabsList>

              <TabsContent value="ai" className="space-y-2">
                <p className="text-sm text-muted-foreground mb-4">
                  Generates brand new questions using AI and creates a mock test.
                </p>
              </TabsContent>

              <TabsContent value="bank" className="space-y-2">
                <p className="text-sm text-muted-foreground mb-4">
                  Creates a mock test using existing questions from your question bank.
                </p>
              </TabsContent>
            </Tabs>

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

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty Level</Label>
                <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
                  <SelectTrigger id="difficulty">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy (Beginner Level)</SelectItem>
                    <SelectItem value="medium">Medium (Intermediate Level)</SelectItem>
                    <SelectItem value="hard">Hard (Advanced Level)</SelectItem>
                    <SelectItem value="expert">Expert (Mastery Level)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="questions">
                  Total Questions: <span className="font-bold">{totalQuestions}</span>
                </Label>
                <Slider
                  id="questions"
                  min={5}
                  max={100}
                  step={5}
                  value={[totalQuestions]}
                  onValueChange={(v) => setTotalQuestions(v[0])}
                  className="mt-2"
                />
              </div>
            </div>

            <Button
              onClick={handleGenerateMockTest}
              disabled={!selectedCert || generating}
              className="w-full"
              size="lg"
            >
              {generating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Generate Mock Test ({source === 'ai' ? 'New Questions' : 'From Bank'})
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Mock Tests List */}
        {selectedCert && (
          <Card>
            <CardHeader>
              <CardTitle>Mock Tests</CardTitle>
              <CardDescription>
                {mockTests.length} mock test{mockTests.length !== 1 ? "s" : ""} available
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : mockTests.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No mock tests yet. Generate one to get started!
                </p>
              ) : (
                <div className="space-y-4">
                  {mockTests.map((test) => (
                    <div
                      key={test.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-lg">{test.name}</h3>
                          <Badge variant={
                            test.difficulty === 'easy' ? 'secondary' :
                              test.difficulty === 'medium' ? 'default' :
                                test.difficulty === 'hard' ? 'destructive' : 'outline'
                          } className="capitalize">
                            {test.difficulty}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{test.description}</p>
                        <div className="flex gap-4 text-sm items-center">
                          <span className="flex items-center gap-1 text-muted-foreground bg-secondary/20 px-2 py-1 rounded">
                            <HelpCircle className="w-3 h-3" />
                            <span className="font-medium text-foreground">{test.totalQuestions}</span> Qs
                          </span>
                          {test.timeLimit && (
                            <span className="flex items-center gap-1 text-muted-foreground bg-secondary/20 px-2 py-1 rounded">
                              <Clock className="w-3 h-3" />
                              <span className="font-medium text-foreground">{test.timeLimit}</span> min
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground ml-auto">
                            Created: {new Date(test.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteMockTest(test.id)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 ml-4"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
