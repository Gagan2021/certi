"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle2, XCircle } from "lucide-react";
import { formatTime } from "@/lib/utils";

interface PracticeInterfaceProps {
  certification: { id: string; name: string; slug: string };
  topic: { id: string; name: string; slug: string };
  questions: Array<{
    id: string;
    question: string;
    difficulty: string;
    explanation?: string | null;
    options: Array<{
      id: string;
      text: string;
      isCorrect: boolean;
      order: number;
    }>;
    concepts?: Array<{
      conceptId: string;
    }>;
  }>;
  mode: string;
}

export function PracticeInterface({ certification, topic, questions, mode }: PracticeInterfaceProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [timerActive, setTimerActive] = useState(true);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  // Timer effect
  useEffect(() => {
    if (!timerActive || showResults) return;
    const interval = setInterval(() => {
      setTimeElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive, showResults]);

  const handleNext = async () => {
    if (isLastQuestion) {
      setTimerActive(false);
      await submitAttempt();
      setShowResults(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const submitAttempt = async () => {
    try {
      const questionAttempts = questions.map((q) => {
        const selected = selectedAnswers[q.id];
        const selectedOption = q.options.find((opt) => opt.id === selected);
        const isCorrect = selectedOption?.isCorrect || false;

        return {
          questionId: q.id,
          selectedOptionId: selected || null,
          isCorrect,
          timeSpent: 0, // Can be enhanced to track per-question time
          conceptIds: q.concepts?.map((c) => c.conceptId) || [],
        };
      });

      const response = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificationId: certification.id,
          topicId: topic.id,
          type: "practice",
          mode,
          questionCount: questions.length,
          totalQuestions: questions.length,
          questionAttempts,
          totalTime: timeElapsed,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Error submitting attempt:", error);
        alert("Failed to save attempt. Please try again.");
      }
    } catch (error) {
      console.error("Error submitting attempt:", error);
      alert("Failed to save attempt. Please try again.");
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleAnswerSelect = (questionId: string, optionId: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  if (showResults) {
    const correctCount = questions.filter((q) => {
      const selected = selectedAnswers[q.id];
      if (!selected) return false;
      const selectedOption = q.options.find((opt) => opt.id === selected);
      return selectedOption?.isCorrect;
    }).length;

    return (
      <div className="container py-12">
        <Card>
          <CardHeader>
            <CardTitle>Practice Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">{correctCount}</div>
                <div className="text-sm text-muted-foreground">Correct</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">{questions.length - correctCount}</div>
                <div className="text-sm text-muted-foreground">Incorrect</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold">
                  {Math.round((correctCount / questions.length) * 100)}%
                </div>
                <div className="text-sm text-muted-foreground">Accuracy</div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold">Review Answers</h3>
              {questions.map((question, idx) => {
                const selected = selectedAnswers[question.id];
                const selectedOption = question.options.find((opt) => opt.id === selected);
                const isCorrect = selectedOption?.isCorrect || false;

                return (
                  <Card key={question.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Question {idx + 1}</span>
                          <Badge variant={isCorrect ? "default" : "destructive"}>
                            {isCorrect ? "Correct" : "Incorrect"}
                          </Badge>
                        </div>
                      </div>
                      <p className="mb-4">{question.question}</p>
                      <div className="space-y-2">
                        {question.options.map((option) => {
                          const isSelected = option.id === selected;
                          const isCorrectOption = option.isCorrect;
                          return (
                            <div
                              key={option.id}
                              className={`p-3 rounded border ${isCorrectOption
                                ? "bg-green-50 border-green-500"
                                : isSelected && !isCorrectOption
                                  ? "bg-red-50 border-red-500"
                                  : ""
                                }`}
                            >
                              {option.text}
                              {isCorrectOption && (
                                <CheckCircle2 className="h-4 w-4 text-green-600 inline ml-2" />
                              )}
                              {isSelected && !isCorrectOption && (
                                <XCircle className="h-4 w-4 text-red-600 inline ml-2" />
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {question.explanation && (
                        <div className="mt-4 p-4 bg-muted rounded">
                          <p className="text-sm font-semibold mb-2">Explanation:</p>
                          <p className="text-sm">{question.explanation}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-12">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{topic.name}</h1>
          <p className="text-muted-foreground">{certification.name} - {mode} Practice</p>
        </div>
        {timerActive && (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span className="font-mono">{formatTime(timeElapsed)}</span>
          </div>
        )}
      </div>

      <Card>
        {!currentQuestion ? (
          <CardContent className="py-10 text-center">
            <p>No questions available for this practice session.</p>
            <Button variant="outline" onClick={() => window.history.back()} className="mt-4">Go Back</Button>
          </CardContent>
        ) : (
          <>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Question {currentIndex + 1} of {questions.length}</CardTitle>
                <Badge variant="secondary">{currentQuestion?.difficulty}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-lg">{currentQuestion.question}</p>

              <RadioGroup
                value={selectedAnswers[currentQuestion.id] || ""}
                onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
              >
                {currentQuestion.options
                  .sort((a, b) => a.order - b.order)
                  .map((option) => (
                    <div key={option.id} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.id} id={option.id} />
                      <Label htmlFor={option.id} className="flex-1 cursor-pointer">
                        {option.text}
                      </Label>
                    </div>
                  ))}
              </RadioGroup>

              <div className="flex justify-between">
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                >
                  Previous
                </Button>
                <Button onClick={handleNext}>
                  {isLastQuestion ? "Submit" : "Next"}
                </Button>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}
