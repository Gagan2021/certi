"use client";

import { useState } from "react";
import { DifficultySelector, PracticeConfig } from "@/components/practice/difficulty-selector";
import { PracticeInterface } from "@/components/practice/practice-interface";
import { useToast } from "@/components/ui/use-toast";
import { Loader2 } from "lucide-react";

interface PracticePageClientProps {
  certification: { id: string; name: string; slug: string };
  topic: { id: string; name: string; slug: string };
}

export function PracticePageClient({ certification, topic }: PracticePageClientProps) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [practiceConfig, setPracticeConfig] = useState<PracticeConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleStartPractice = async (config: PracticeConfig) => {
    setIsLoading(true);
    try {
      // Fetch questions based on difficulty and count
      const response = await fetch(
        `/api/questions/by-difficulty?topicId=${topic.id}&difficulty=${config.difficulty}&limit=${config.questionCount}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch questions");
      }

      const fetchedQuestions = await response.json();

      if (fetchedQuestions.length === 0) {
        toast({
          title: "No Questions Available",
          description: "No questions found for the selected difficulty level. Try a different difficulty.",
          variant: "destructive",
        });
        return;
      }

      if (fetchedQuestions.length < config.questionCount) {
        toast({
          title: "Limited Questions",
          description: `Only ${fetchedQuestions.length} questions available for this difficulty level.`,
        });
      }

      setQuestions(fetchedQuestions);
      setPracticeConfig(config);
    } catch (error) {
      console.error("Error starting practice:", error);
      toast({
        title: "Error",
        description: "Failed to start practice. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading questions...</p>
          </div>
        </div>
      </div>
    );
  }

  if (practiceConfig && questions.length > 0) {
    return (
      <PracticeInterface
        certification={certification}
        topic={topic}
        questions={questions}
        mode={practiceConfig.mode}
      />
    );
  }

  return (
    <DifficultySelector
      certification={certification}
      topic={topic}
      onStartPractice={handleStartPractice}
    />
  );
}