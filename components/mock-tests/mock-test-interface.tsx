"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Clock, CheckCircle2, XCircle, AlertTriangle, SkipForward, MinusCircle } from "lucide-react";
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
    const [skippedQuestions, setSkippedQuestions] = useState<Set<string>>(new Set());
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
            submitAttempt();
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
                const isSkipped = skippedQuestions.has(q.id) || !selected;
                const selectedOption = q.options.find((opt) => opt.id === selected);
                const isCorrect = !isSkipped && (selectedOption?.isCorrect || false);

                return {
                    questionId: q.id,
                    selectedOptionId: selected || null,
                    isCorrect,
                    isSkipped,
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

    const exitMockTest = () => {
        router.push(`/${certification.slug}/mock-tests`);
    };

    if (showResults) {
        // Calculate stats with skipped questions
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
        const attemptedCount = questions.length - skippedCount;
        const score = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;
        const overallScore = Math.round((correctCount / questions.length) * 100);
        const passed = overallScore >= 70; // 70% passing score (based on total)

        return (
            <div className="h-screen flex flex-col overflow-hidden">
                {/* Results page - scrollable content */}
                <div className="flex-1 overflow-y-auto">
                    <div className="container py-8 md:py-12">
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
                                        <div className="text-3xl font-bold text-blue-600">{overallScore}%</div>
                                        <div className="text-sm text-muted-foreground">Overall Score</div>
                                    </div>
                                </div>

                                {skippedCount > 0 && (
                                    <div className="text-center text-sm text-muted-foreground">
                                        <p>Accuracy on attempted questions: <strong>{score}%</strong> ({correctCount}/{attemptedCount})</p>
                                        <p className="text-yellow-600">⚠️ You skipped {skippedCount} question{skippedCount !== 1 ? 's' : ''}. Skipped questions count as incorrect for overall score.</p>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <h3 className="font-semibold">Review Answers</h3>
                                    {questions.map((question, idx) => {
                                        const selected = selectedAnswers[question.id];
                                        const isSkipped = skippedQuestions.has(question.id) || !selected;
                                        const selectedOption = question.options.find((opt) => opt.id === selected);
                                        const isCorrect = !isSkipped && (selectedOption?.isCorrect || false);

                                        // Determine status
                                        let status: "correct" | "incorrect" | "skipped";
                                        let badgeVariant: "default" | "destructive" | "secondary";
                                        let StatusIcon: typeof CheckCircle2;
                                        let borderClass: string;

                                        if (isSkipped) {
                                            status = "skipped";
                                            badgeVariant = "secondary";
                                            StatusIcon = MinusCircle;
                                            borderClass = "border-yellow-300 dark:border-yellow-700";
                                        } else if (isCorrect) {
                                            status = "correct";
                                            badgeVariant = "default";
                                            StatusIcon = CheckCircle2;
                                            borderClass = "border-green-300 dark:border-green-700";
                                        } else {
                                            status = "incorrect";
                                            badgeVariant = "destructive";
                                            StatusIcon = XCircle;
                                            borderClass = "border-red-300 dark:border-red-700";
                                        }

                                        return (
                                            <Card key={question.id} className={borderClass}>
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
                                                        {question.options.map((option, index) => {
                                                            const isSelected = option.id === selected;
                                                            const isCorrectOption = option.isCorrect;

                                                            // Dynamic Clean Label Logic
                                                            const cleanText = option.text.replace(/^[A-Z][:.)]\\s+/, '');
                                                            const label = String.fromCharCode(65 + index);

                                                            let bgClass = "";
                                                            if (isCorrectOption) {
                                                                bgClass = "bg-green-50 dark:bg-green-950/30 border-green-500";
                                                            } else if (isSelected && !isCorrectOption) {
                                                                bgClass = "bg-red-50 dark:bg-red-950/30 border-red-500";
                                                            }

                                                            return (
                                                                <div
                                                                    key={option.id}
                                                                    className={`p-3 rounded border flex items-start ${bgClass}`}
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
                                                    {isSkipped && (
                                                        <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded border border-yellow-300">
                                                            <p className="text-sm text-yellow-700 dark:text-yellow-400">
                                                                You skipped this question. The correct answer is highlighted above.
                                                            </p>
                                                        </div>
                                                    )}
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
                                                        text = text.replace(/\\[object Object\\]/g, "");

                                                        // Dynamic Replacement of "Option X" references
                                                        // Matches: "Option A", "option B", "Option C"
                                                        text = text.replace(/(Option\\s+)([A-D])/gi, (match, prefix, letter) => {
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
                                                                        <p className="whitespace-pre-wrap">{section.trim()}</p>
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
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen overflow-hidden flex flex-col p-4 md:p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h1 className="text-xl md:text-2xl font-bold">{certification.name} Mock Test</h1>
                    <p className="text-sm text-muted-foreground">Full Exam Simulation</p>
                </div>
                {timerActive && (
                    <div className="flex items-center gap-4">
                        <div className="text-sm font-medium hidden sm:block">
                            Question {currentIndex + 1} of {questions.length}
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md border">
                            <Clock className={`h-4 w-4 ${timeRemaining < 300 ? 'text-red-500 animate-pulse' : ''}`} />
                            <span className={`font-mono font-bold ${timeRemaining < 300 ? 'text-red-500' : ''}`}>
                                {formatTime(timeRemaining)}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Question Navigation Map - Compact */}
            <div className="mb-3 overflow-x-auto pb-1">
                <div className="flex gap-1.5 min-w-max">
                    {questions.map((q, idx) => {
                        const isAnswered = !!selectedAnswers[q.id];
                        const isSkipped = skippedQuestions.has(q.id);
                        const isCurrent = idx === currentIndex;

                        let bgClass = "bg-muted hover:bg-muted/80";
                        if (isCurrent) {
                            bgClass = "bg-primary text-primary-foreground ring-2 ring-primary ring-offset-1";
                        } else if (isAnswered) {
                            bgClass = "bg-green-500 text-white";
                        } else if (isSkipped) {
                            bgClass = "bg-yellow-400 text-yellow-900";
                        }

                        return (
                            <button
                                key={q.id}
                                onClick={() => setCurrentIndex(idx)}
                                className={`w-7 h-7 text-xs rounded-full flex items-center justify-center border transition-colors font-medium ${bgClass}`}
                            >
                                {idx + 1}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Main Question Card - Flex grow to fill remaining space */}
            <Card className="flex-1 flex flex-col overflow-hidden">
                <CardHeader className="py-3 px-4 border-b">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold">Q{currentIndex + 1}/{questions.length}</span>
                            <Badge variant="outline" className="text-xs">{currentQuestion.difficulty}</Badge>
                            {skippedQuestions.has(currentQuestion.id) && (
                                <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 text-xs">
                                    Skipped
                                </Badge>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col p-4 overflow-hidden">
                    {/* Question text */}
                    <div className="p-3 bg-muted/30 rounded-lg mb-4">
                        <p className="text-base md:text-lg leading-relaxed">{currentQuestion.question}</p>
                    </div>

                    {/* Options - scrollable only if needed */}
                    <div className="flex-1 overflow-y-auto">
                        <RadioGroup
                            value={selectedAnswers[currentQuestion.id] || ""}
                            onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
                            className="space-y-2"
                        >
                            {currentQuestion.options
                                .map((option, index) => {
                                    const cleanText = option.text.replace(/^[A-Z][:.)]\\s+/, '');
                                    const label = String.fromCharCode(65 + index);

                                    return (
                                        <div
                                            key={option.id}
                                            className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer"
                                            onClick={() => handleAnswerSelect(currentQuestion.id, option.id)}
                                        >
                                            <RadioGroupItem value={option.id} id={option.id} />
                                            <Label htmlFor={option.id} className="flex-1 cursor-pointer font-normal text-sm md:text-base leading-relaxed">
                                                <span className="font-semibold text-primary mr-2">{label}:</span> {cleanText}
                                            </Label>
                                        </div>
                                    )
                                })}
                        </RadioGroup>
                    </div>

                    {/* Navigation Buttons - Fixed at bottom */}
                    <div className="flex justify-between items-center pt-3 mt-3 border-t">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handlePrevious}
                            disabled={currentIndex === 0}
                        >
                            Previous
                        </Button>

                        <div className="flex gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleSkip}
                                className="text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50 dark:hover:bg-yellow-950"
                            >
                                <SkipForward className="h-4 w-4 mr-1" />
                                Skip
                            </Button>

                            <Button
                                size="sm"
                                onClick={handleNext}
                                disabled={isSubmitting || (!selectedAnswers[currentQuestion.id] && !skippedQuestions.has(currentQuestion.id))}
                            >
                                {isSubmitting ? "Submitting..." : isLastQuestion ? "Submit" : "Next"}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
