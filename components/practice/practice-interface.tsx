"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle2, XCircle, SkipForward, MinusCircle } from "lucide-react";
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
  const [skippedQuestions, setSkippedQuestions] = useState<Set<string>>(new Set());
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

  const handleSkip = () => {
    // Mark current question as skipped
    setSkippedQuestions((prev) => new Set(prev).add(currentQuestion.id));
    // Clear any selected answer for this question
    setSelectedAnswers((prev) => {
      const newAnswers = { ...prev };
      delete newAnswers[currentQuestion.id];
      return newAnswers;
    });

    if (isLastQuestion) {
      setTimerActive(false);
      submitAttempt().then(() => setShowResults(true));
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const submitAttempt = async () => {
    try {
      const questionAttempts = questions.map((q) => {
        const selected = selectedAnswers[q.id];
        const isSkipped = skippedQuestions.has(q.id) || !selected;
        const selectedOption = q.options.find((opt) => opt.id === selected);
        const isCorrect = !isSkipped && (selectedOption?.isCorrect || false);

        return {
          questionId: q.id,
          selectedOptionId: selected || null,
          isCorrect,
          isSkipped, // Track if question was skipped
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
    // Remove from skipped if user answers
    setSkippedQuestions((prev) => {
      const newSet = new Set(prev);
      newSet.delete(questionId);
      return newSet;
    });

    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  if (showResults) {
    // Calculate stats with skipped questions as separate category
    const correctCount = questions.filter((q) => {
      const selected = selectedAnswers[q.id];
      if (!selected || skippedQuestions.has(q.id)) return false;
      const selectedOption = q.options.find((opt) => opt.id === selected);
      return selectedOption?.isCorrect;
    }).length;

    const skippedCount = questions.filter((q) =>
      skippedQuestions.has(q.id) || !selectedAnswers[q.id]
    ).length;

    const incorrectCount = questions.length - correctCount - skippedCount;

    // Accuracy based on attempted questions only
    const attemptedCount = questions.length - skippedCount;
    const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    return (
      <div className="container py-12">
        <Card>
          <CardHeader>
            <CardTitle>Practice Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center p-4 bg-green-50 dark:bg-green-950/30 rounded-lg">
                <div className="text-3xl font-bold text-green-600">{correctCount}</div>
                <div className="text-sm text-muted-foreground">Correct</div>
              </div>
              <div className="text-center p-4 bg-red-50 dark:bg-red-950/30 rounded-lg">
                <div className="text-3xl font-bold text-red-600">{incorrectCount}</div>
                <div className="text-sm text-muted-foreground">Incorrect</div>
              </div>
              <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg">
                <div className="text-3xl font-bold text-yellow-600">{skippedCount}</div>
                <div className="text-sm text-muted-foreground">Skipped</div>
              </div>
              <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                <div className="text-3xl font-bold text-blue-600">{accuracy}%</div>
                <div className="text-sm text-muted-foreground">Accuracy</div>
              </div>
            </div>

            {skippedCount > 0 && (
              <p className="text-sm text-muted-foreground text-center">
                Note: Accuracy is calculated based on {attemptedCount} attempted question{attemptedCount !== 1 ? 's' : ''} only.
              </p>
            )}

            <div className="space-y-4">
              <h3 className="font-semibold">Review Answers</h3>
              {questions.map((question, idx) => {
                const selected = selectedAnswers[question.id];
                const isSkipped = skippedQuestions.has(question.id) || !selected;
                const selectedOption = question.options.find((opt) => opt.id === selected);
                const isCorrect = !isSkipped && (selectedOption?.isCorrect || false);

                // Determine status and badge variant
                let status: "correct" | "incorrect" | "skipped";
                let badgeVariant: "default" | "destructive" | "secondary";
                let StatusIcon: typeof CheckCircle2;

                if (isSkipped) {
                  status = "skipped";
                  badgeVariant = "secondary";
                  StatusIcon = MinusCircle;
                } else if (isCorrect) {
                  status = "correct";
                  badgeVariant = "default";
                  StatusIcon = CheckCircle2;
                } else {
                  status = "incorrect";
                  badgeVariant = "destructive";
                  StatusIcon = XCircle;
                }

                return (
                  <Card key={question.id} className={
                    status === "skipped"
                      ? "border-yellow-300 dark:border-yellow-700"
                      : status === "correct"
                        ? "border-green-300 dark:border-green-700"
                        : "border-red-300 dark:border-red-700"
                  }>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">Question {idx + 1}</span>
                          <Badge variant={badgeVariant} className="capitalize flex items-center gap-1">
                            <StatusIcon className="h-3 w-3" />
                            {status}
                          </Badge>
                        </div>
                      </div>
                      <p className="mb-4">{question.question}</p>
                      <div className="space-y-2">
                        {question.options.map((option) => {
                          const isSelected = option.id === selected;
                          const isCorrectOption = option.isCorrect;

                          let bgClass = "";
                          if (isCorrectOption) {
                            bgClass = "bg-green-50 dark:bg-green-950/30 border-green-500";
                          } else if (isSelected && !isCorrectOption) {
                            bgClass = "bg-red-50 dark:bg-red-950/30 border-red-500";
                          }

                          return (
                            <div
                              key={option.id}
                              className={`p-3 rounded border ${bgClass}`}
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
                      {isSkipped && (
                        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded border border-yellow-300">
                          <p className="text-sm text-yellow-700 dark:text-yellow-400">
                            You skipped this question. The correct answer is highlighted above.
                          </p>
                        </div>
                      )}
                      {question.explanation && (
                        <div className="mt-4 p-4 bg-muted rounded">
                          <p className="text-sm font-semibold mb-2">Explanation:</p>
                          <p className="text-sm whitespace-pre-wrap">{question.explanation}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="flex justify-center gap-4 pt-4">
              <Button variant="outline" onClick={() => window.history.back()}>
                Back to Topics
              </Button>
              <Button onClick={() => window.location.reload()}>
                Practice Again
              </Button>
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
          <div className="flex items-center gap-2 bg-muted px-4 py-2 rounded-lg">
            <Clock className="h-4 w-4" />
            <span className="font-mono">{formatTime(timeElapsed)}</span>
          </div>
        )}
      </div>

      {/* Question Navigation Pills */}
      <div className="mb-4 flex flex-wrap gap-2">
        {questions.map((q, idx) => {
          const isAnswered = !!selectedAnswers[q.id];
          const isSkipped = skippedQuestions.has(q.id);
          const isCurrent = idx === currentIndex;

          let bgClass = "bg-muted hover:bg-muted/80";
          if (isCurrent) {
            bgClass = "bg-primary text-primary-foreground";
          } else if (isAnswered) {
            bgClass = "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300";
          } else if (isSkipped) {
            bgClass = "bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300";
          }

          return (
            <button
              key={q.id}
              onClick={() => setCurrentIndex(idx)}
              className={`w-8 h-8 rounded-full text-sm font-medium transition-colors ${bgClass}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <Card className="min-h-[400px]"> {/* Minimum height for question card */}
        {!currentQuestion ? (
          <CardContent className="py-10 text-center flex flex-col items-center justify-center min-h-[350px]">
            <p>No questions available for this practice session.</p>
            <Button variant="outline" onClick={() => window.history.back()} className="mt-4">Go Back</Button>
          </CardContent>
        ) : (
          <>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Question {currentIndex + 1} of {questions.length}</CardTitle>
                <div className="flex items-center gap-2">
                  {skippedQuestions.has(currentQuestion.id) && (
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-700">
                      Skipped
                    </Badge>
                  )}
                  <Badge variant="secondary">{currentQuestion?.difficulty}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 min-h-[300px] flex flex-col"> {/* Min height for content */}
              {/* Question text with minimum height */}
              <div className="min-h-[80px] p-4 bg-muted/30 rounded-lg">
                <p className="text-lg leading-relaxed">{currentQuestion.question}</p>
              </div>

              <div className="flex-1"> {/* This will expand to fill space */}
                <RadioGroup
                  value={selectedAnswers[currentQuestion.id] || ""}
                  onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
                  className="space-y-3"
                >
                  {currentQuestion.options
                    .sort((a, b) => a.order - b.order)
                    .map((option, idx) => (
                      <div
                        key={option.id}
                        className="flex items-center space-x-3 p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                        onClick={() => handleAnswerSelect(currentQuestion.id, option.id)}
                      >
                        <RadioGroupItem value={option.id} id={option.id} />
                        <Label htmlFor={option.id} className="flex-1 cursor-pointer text-base">
                          <span className="font-medium mr-2">{String.fromCharCode(65 + idx)}.</span>
                          {option.text}
                        </Label>
                      </div>
                    ))}
                </RadioGroup>
              </div>

              {/* Navigation buttons */}
              <div className="flex justify-between items-center pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                >
                  Previous
                </Button>

                <div className="flex gap-2">
                  {/* Skip Button */}
                  <Button
                    variant="ghost"
                    onClick={handleSkip}
                    className="text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50"
                  >
                    <SkipForward className="h-4 w-4 mr-2" />
                    Skip
                  </Button>

                  {/* Next/Submit Button */}
                  <Button
                    onClick={handleNext}
                    disabled={!selectedAnswers[currentQuestion.id] && !skippedQuestions.has(currentQuestion.id)}
                  >
                    {isLastQuestion ? "Submit" : "Next"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </>
        )}
      </Card>
    </div>
  );
}

