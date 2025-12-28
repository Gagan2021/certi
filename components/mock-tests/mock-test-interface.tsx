"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { formatTime } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface MockTestInterfaceProps {
    certification: {
        id: string;
        name: string;
        slug: string;
        description?: string | null;
        icon?: string | null;
        provider?: string | null;
        isFree?: boolean;
        price?: number | null;
        imageUrl?: string | null;
        isPublic?: boolean;
        createdAt?: Date;
        updatedAt?: Date;
    };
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
    timeLimitMinutes?: number;
    /** ID of the specific mock test being taken (for tracking attempts) */
    mockTestId?: string;
}

// Force export to ensure TypeScript picks up changes
export type { MockTestInterfaceProps };

export function MockTestInterface({ certification, questions, timeLimitMinutes = 90, mockTestId }: MockTestInterfaceProps) {
    const router = useRouter();
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
    const [showResults, setShowResults] = useState(false);
    const [timeElapsed, setTimeElapsed] = useState(0);
    const [timerActive, setTimerActive] = useState(true);
    const [timeRemaining, setTimeRemaining] = useState(timeLimitMinutes * 60);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const currentQuestion = questions[currentIndex];
    const isLastQuestion = currentIndex === questions.length - 1;

    // Timer effect (Countdown)
    useEffect(() => {
        if (!timerActive || showResults) return;
        const interval = setInterval(() => {
            setTimeElapsed((prev) => prev + 1);
            setTimeRemaining((prev) => {
                if (prev <= 1) {
                    // Time up!
                    clearInterval(interval);
                    setTimerActive(false);
                    submitAttempt(); // Auto submit
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, [timerActive, showResults]);

    const handleNext = async () => {
        if (isLastQuestion) {
            setTimerActive(false);
            await submitAttempt();
        } else {
            setCurrentIndex((prev) => prev + 1);
        }
    };

    const submitAttempt = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);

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
                    topicId: null, // Full mock test doesn't belong to a single topic
                    type: "mock_test",
                    mockTestId: mockTestId || null, // Track specific mock test ID if available
                    mode: "exam",
                    questionCount: questions.length,
                    totalQuestions: questions.length,
                    questionAttempts,
                    totalTime: timeElapsed,
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                console.error("Error submitting attempt:", error);
                setIsSubmitting(false); // Allow retry on error
            } else {
                setShowResults(true);
            }
        } catch (error) {
            console.error("Error submitting attempt:", error);
            setIsSubmitting(false);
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

    const exitMockTest = () => {
        router.push(`/${certification.slug}/mock-tests`);
    };

    if (showResults) {
        const correctCount = questions.filter((q) => {
            const selected = selectedAnswers[q.id];
            if (!selected) return false;
            const selectedOption = q.options.find((opt) => opt.id === selected);
            return selectedOption?.isCorrect;
        }).length;

        const score = Math.round((correctCount / questions.length) * 100);
        const passed = score >= 90; // 90% passing score

        return (
            <div className="container py-12">
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle>Mock Test Results</CardTitle>
                            <Button onClick={exitMockTest}>Back to Mock Tests</Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="text-center py-8">
                            {passed ? (
                                <div className="flex flex-col items-center gap-4">
                                    <CheckCircle2 className="h-16 w-16 text-green-500" />
                                    <h2 className="text-3xl font-bold text-green-600">PASSED</h2>
                                    <p className="text-muted-foreground">Great job! You are ready for the exam.</p>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-4">
                                    <AlertTriangle className="h-16 w-16 text-orange-500" />
                                    <h2 className="text-3xl font-bold text-orange-600">NEEDS IMPROVEMENT</h2>
                                    <p className="text-muted-foreground">Keep practicing to improve your score.</p>
                                </div>
                            )}
                        </div>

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
                                <div className="text-3xl font-bold">{score}%</div>
                                <div className="text-sm text-muted-foreground">Score</div>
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
                                                {question.options.map((option, index) => {
                                                    const isSelected = option.id === selected;
                                                    const isCorrectOption = option.isCorrect;

                                                    // Dynamic Clean Label Logic
                                                    const cleanText = option.text.replace(/^[A-Z][:.)]\s+/, '');
                                                    const label = String.fromCharCode(65 + index);

                                                    return (
                                                        <div
                                                            key={option.id}
                                                            className={`p-3 rounded border flex items-start ${isCorrectOption
                                                                ? "bg-green-50 border-green-500"
                                                                : isSelected && !isCorrectOption
                                                                    ? "bg-red-50 border-red-500"
                                                                    : ""
                                                                }`}
                                                        >
                                                            <span className="font-bold mr-2 mt-0.5 min-w-[1.5rem]">{label}:</span>
                                                            <div className="flex-1">
                                                                {cleanText}
                                                                {isCorrectOption && (
                                                                    <CheckCircle2 className="h-4 w-4 text-green-600 inline ml-2 align-text-bottom" />
                                                                )}
                                                                {isSelected && !isCorrectOption && (
                                                                    <XCircle className="h-4 w-4 text-red-600 inline ml-2 align-text-bottom" />
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            {question.explanation && (() => {
                                                // Create a map from Original Letter (based on DB order) -> New Letter (based on current index)
                                                const letterMap = new Map<string, string>();

                                                question.options.forEach((opt, currentIndex) => {
                                                    if (typeof opt.order === 'number') {
                                                        // Assume 0-based index for Order (0=A, 1=B, 2=C, 3=D)
                                                        const originalChar = String.fromCharCode(65 + opt.order);
                                                        const newChar = String.fromCharCode(65 + currentIndex);
                                                        letterMap.set(originalChar, newChar);
                                                    }
                                                });

                                                let text = question.explanation;

                                                // Clean known data artifacts (e.g., [object Object])
                                                text = text.replace(/\[object Object\]/g, "");

                                                // Dynamic Replacement of "Option X" references
                                                // Matches: "Option A", "option B", "Option C"
                                                text = text.replace(/(Option\s+)([A-D])/gi, (match, prefix, letter) => {
                                                    const originalLetter = letter.toUpperCase();
                                                    if (letterMap.has(originalLetter)) {
                                                        const newLetter = letterMap.get(originalLetter);
                                                        return `${prefix}${newLetter}`;
                                                    }
                                                    return match; // No change if not found
                                                });

                                                // Formatting Sections
                                                const sections = text.split("###").filter(s => s.trim().length > 0);

                                                return (
                                                    <div className="mt-4 p-4 bg-muted/30 rounded-lg border text-sm leading-relaxed">
                                                        <p className="font-bold mb-2 flex items-center gap-2">
                                                            <span className="bg-primary/10 text-primary p-1 rounded">Explanation</span>
                                                        </p>

                                                        {sections.map((section, i) => (
                                                            <div key={i} className="mb-3 last:mb-0">
                                                                <p>{section.trim()}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                            })()}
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
                    <h1 className="text-2xl font-bold">{certification.name} Mock Test</h1>
                    <p className="text-muted-foreground">Full Exam Simulation</p>
                </div>
                {timerActive && (
                    <div className="flex items-center gap-4">
                        <div className="text-sm font-medium">
                            Question {currentIndex + 1} of {questions.length}
                        </div>
                        <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-md border">
                            <Clock className={`h-4 w-4 ${timeRemaining < 300 ? 'text-red-500 animate-pulse' : ''}`} />
                            <span className={`font-mono font-bold ${timeRemaining < 300 ? 'text-red-500' : ''}`}>
                                {formatTime(timeRemaining)}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <Badge variant="outline">Difficulty: {currentQuestion.difficulty}</Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <p className="text-lg">{currentQuestion.question}</p>

                    <RadioGroup
                        value={selectedAnswers[currentQuestion.id] || ""}
                        onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
                    >
                        {currentQuestion.options
                            .map((option, index) => {
                                // Strip existing "A: ", "B: " prefixes if they exist in DB
                                const cleanText = option.text.replace(/^[A-Z][:.)]\s+/, '');
                                const label = String.fromCharCode(65 + index); // A, B, C, D...

                                return (
                                    <div key={option.id} className="flex items-center space-x-2 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors">
                                        <RadioGroupItem value={option.id} id={option.id} />
                                        <Label htmlFor={option.id} className="flex-1 cursor-pointer font-normal text-base leading-relaxed">
                                            <span className="font-semibold text-primary mr-1">{label}:</span> {cleanText}
                                        </Label>
                                    </div>
                                )
                            })}
                    </RadioGroup>

                    <div className="flex justify-between pt-4">
                        <Button
                            variant="outline"
                            onClick={handlePrevious}
                            disabled={currentIndex === 0}
                        >
                            Previous
                        </Button>
                        <Button onClick={handleNext} disabled={isSubmitting}>
                            {isSubmitting ? "Submitting..." : isLastQuestion ? "Submit Exam" : "Next Question"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Question Navigation Map */}
            <div className="mt-8">
                <h3 className="text-sm font-semibold mb-3">Question Map</h3>
                <div className="flex flex-wrap gap-2">
                    {questions.map((q, idx) => (
                        <button
                            key={q.id}
                            onClick={() => setCurrentIndex(idx)}
                            className={`w-8 h-8 text-xs rounded-full flex items-center justify-center border transition-colors
                  ${currentIndex === idx ? 'ring-2 ring-primary ring-offset-2' : ''}
                  ${selectedAnswers[q.id]
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-background hover:bg-muted'
                                }
                `}
                        >
                            {idx + 1}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
