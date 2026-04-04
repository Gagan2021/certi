"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CheckCircle2, XCircle, MinusCircle, Eye, Trophy, Target, Clock, TrendingUp, AlertTriangle } from "lucide-react";

interface MockAttemptDetails {
    id: string;
    mockTestId: string | null;
    mockTestName: string | null;
    certificationName: string;
    certificationSlug: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    timeTaken: number | null;
    startedAt: Date;
    completedAt: Date | null;
    isPassed: boolean;
    questionAttempts: Array<{
        id: string;
        questionId: string;
        questionText: string;
        selectedOptionId: string | null;
        selectedOptionText: string | null;
        correctOptionText: string;
        isCorrect: boolean;
        isSkipped: boolean;
        explanation: string | null;
        options: Array<{
            id: string;
            text: string;
            isCorrect: boolean;
            order: number;
        }>;
    }>;
}

interface MockAttemptsListProps {
    attempts: MockAttemptDetails[];
    totalMockAttempts: number;
}

export function MockAttemptsList({ attempts, totalMockAttempts }: MockAttemptsListProps) {
    const [selectedAttempt, setSelectedAttempt] = useState<MockAttemptDetails | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}m ${secs}s`;
    };

    const formatDate = (date: Date) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const openAttemptDetails = (attempt: MockAttemptDetails) => {
        setSelectedAttempt(attempt);
        setIsDialogOpen(true);
    };

    return (
        <>
            {/* Summary Card - Total Mocks Attempted */}
            <Card className="border-primary/20">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Trophy className="h-6 w-6 text-primary" />
                        <CardTitle>Mock Tests Summary</CardTitle>
                    </div>
                    <CardDescription>Your complete mock test history</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 bg-primary/5 rounded-lg">
                            <div className="text-3xl font-bold text-primary">{totalMockAttempts}</div>
                            <div className="text-sm text-muted-foreground">Total Mocks Attempted</div>
                        </div>
                        <div className="text-center p-4 bg-green-500/10 rounded-lg">
                            <div className="text-3xl font-bold text-green-600">
                                {attempts.filter(a => a.isPassed).length}
                            </div>
                            <div className="text-sm text-muted-foreground">Passed</div>
                        </div>
                        <div className="text-center p-4 bg-orange-500/10 rounded-lg">
                            <div className="text-3xl font-bold text-orange-600">
                                {attempts.filter(a => !a.isPassed).length}
                            </div>
                            <div className="text-sm text-muted-foreground">Needs Improvement</div>
                        </div>
                        <div className="text-center p-4 bg-blue-500/10 rounded-lg">
                            <div className="text-3xl font-bold text-blue-600">
                                {attempts.length > 0
                                    ? Math.round(attempts.reduce((acc, a) => acc + a.score, 0) / attempts.length)
                                    : 0}%
                            </div>
                            <div className="text-sm text-muted-foreground">Average Score</div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Individual Mock Attempts List */}
            <Card>
                <CardHeader>
                    <CardTitle>Mock Test Attempts</CardTitle>
                    <CardDescription>Click on any attempt to view full results</CardDescription>
                </CardHeader>
                <CardContent>
                    {attempts.length > 0 ? (
                        <div className="space-y-3">
                            {attempts.map((attempt, index) => (
                                <div
                                    key={attempt.id}
                                    className={`p-4 rounded-lg border transition-all hover:shadow-md cursor-pointer ${attempt.isPassed
                                            ? 'border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-900'
                                            : 'border-orange-200 bg-orange-50/50 dark:bg-orange-950/20 dark:border-orange-900'
                                        }`}
                                    onClick={() => openAttemptDetails(attempt)}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${attempt.isPassed ? 'bg-green-100 dark:bg-green-900' : 'bg-orange-100 dark:bg-orange-900'
                                                }`}>
                                                {attempt.isPassed
                                                    ? <CheckCircle2 className="h-5 w-5 text-green-600" />
                                                    : <AlertTriangle className="h-5 w-5 text-orange-600" />
                                                }
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <p className="font-semibold">
                                                        {attempt.mockTestName || `Mock Test`}
                                                    </p>
                                                    <Badge variant={attempt.isPassed ? "default" : "secondary"} className="text-xs">
                                                        {attempt.isPassed ? "PASSED" : "NEEDS WORK"}
                                                    </Badge>
                                                </div>
                                                <p className="text-sm text-muted-foreground">
                                                    {attempt.certificationName} • {formatDate(attempt.startedAt)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className={`text-2xl font-bold ${attempt.isPassed ? 'text-green-600' : 'text-orange-600'
                                                    }`}>
                                                    {Math.round(attempt.score)}%
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                    {attempt.correctCount}/{attempt.totalQuestions} correct
                                                </p>
                                            </div>
                                            <Button variant="ghost" size="sm" className="gap-1">
                                                <Eye className="h-4 w-4" />
                                                View
                                            </Button>
                                        </div>
                                    </div>
                                    {attempt.timeTaken && (
                                        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                                            <Clock className="h-3 w-3" />
                                            Time taken: {formatTime(attempt.timeTaken)}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-12">
                            <Trophy className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                            <p className="text-muted-foreground">No mock tests attempted yet.</p>
                            <p className="text-sm text-muted-foreground">Start a mock test to see your results here!</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Full Result Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    {selectedAttempt && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    {selectedAttempt.isPassed
                                        ? <CheckCircle2 className="h-6 w-6 text-green-600" />
                                        : <AlertTriangle className="h-6 w-6 text-orange-600" />
                                    }
                                    {selectedAttempt.mockTestName || "Mock Test"} Results
                                </DialogTitle>
                            </DialogHeader>

                            <div className="space-y-6">
                                {/* Score Summary */}
                                <div className="text-center py-6 bg-muted/30 rounded-lg">
                                    {selectedAttempt.isPassed ? (
                                        <div className="flex flex-col items-center gap-2">
                                            <CheckCircle2 className="h-16 w-16 text-green-500" />
                                            <h2 className="text-3xl font-bold text-green-600">PASSED</h2>
                                            <p className="text-muted-foreground">Great job! You met the passing criteria.</p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center gap-2">
                                            <AlertTriangle className="h-16 w-16 text-orange-500" />
                                            <h2 className="text-3xl font-bold text-orange-600">NEEDS IMPROVEMENT</h2>
                                            <p className="text-muted-foreground">Keep practicing to improve your score.</p>
                                        </div>
                                    )}
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-4 gap-4">
                                    <div className="text-center p-4 bg-green-50 dark:bg-green-950/30 rounded-lg">
                                        <div className="text-2xl font-bold text-green-600">{selectedAttempt.correctCount}</div>
                                        <div className="text-sm text-muted-foreground">Correct</div>
                                    </div>
                                    <div className="text-center p-4 bg-red-50 dark:bg-red-950/30 rounded-lg">
                                        <div className="text-2xl font-bold text-red-600">
                                            {selectedAttempt.totalQuestions - selectedAttempt.correctCount -
                                                selectedAttempt.questionAttempts.filter(q => q.isSkipped).length}
                                        </div>
                                        <div className="text-sm text-muted-foreground">Incorrect</div>
                                    </div>
                                    <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg">
                                        <div className="text-2xl font-bold text-yellow-600">
                                            {selectedAttempt.questionAttempts.filter(q => q.isSkipped).length}
                                        </div>
                                        <div className="text-sm text-muted-foreground">Skipped</div>
                                    </div>
                                    <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                                        <div className="text-2xl font-bold text-blue-600">{Math.round(selectedAttempt.score)}%</div>
                                        <div className="text-sm text-muted-foreground">Score</div>
                                    </div>
                                </div>

                                {/* Question Review */}
                                <div className="space-y-4">
                                    <h3 className="font-semibold text-lg">Review All Questions</h3>
                                    {selectedAttempt.questionAttempts.map((qa, idx) => {
                                        let borderClass = "border-green-300 dark:border-green-700";
                                        let StatusIcon = CheckCircle2;
                                        let statusText = "correct";
                                        let badgeVariant: "default" | "destructive" | "secondary" = "default";

                                        if (qa.isSkipped) {
                                            borderClass = "border-yellow-300 dark:border-yellow-700";
                                            StatusIcon = MinusCircle;
                                            statusText = "skipped";
                                            badgeVariant = "secondary";
                                        } else if (!qa.isCorrect) {
                                            borderClass = "border-red-300 dark:border-red-700";
                                            StatusIcon = XCircle;
                                            statusText = "incorrect";
                                            badgeVariant = "destructive";
                                        }

                                        return (
                                            <Card key={qa.id} className={borderClass}>
                                                <CardContent className="pt-4">
                                                    <div className="flex items-start justify-between mb-3">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold">Question {idx + 1}</span>
                                                            <Badge variant={badgeVariant} className="capitalize flex items-center gap-1">
                                                                <StatusIcon className="h-3 w-3" />
                                                                {statusText}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                    <p className="mb-4 text-sm">{qa.questionText}</p>
                                                    <div className="space-y-2">
                                                        {qa.options.map((option, optIdx) => {
                                                            const isSelected = option.id === qa.selectedOptionId;
                                                            const isCorrectOption = option.isCorrect;
                                                            const label = String.fromCharCode(65 + optIdx);

                                                            let bgClass = "";
                                                            if (isCorrectOption) {
                                                                bgClass = "bg-green-50 dark:bg-green-950/30 border-green-500";
                                                            } else if (isSelected && !isCorrectOption) {
                                                                bgClass = "bg-red-50 dark:bg-red-950/30 border-red-500";
                                                            }

                                                            return (
                                                                <div
                                                                    key={option.id}
                                                                    className={`p-2 rounded border flex items-start text-sm ${bgClass}`}
                                                                >
                                                                    <span className="font-bold mr-2 min-w-[1.5rem]">{label}:</span>
                                                                    <div className="flex-1">
                                                                        {option.text}
                                                                        {isCorrectOption && (
                                                                            <CheckCircle2 className="h-4 w-4 text-green-600 inline ml-2" />
                                                                        )}
                                                                        {isSelected && !isCorrectOption && (
                                                                            <XCircle className="h-4 w-4 text-red-600 inline ml-2" />
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                    {qa.explanation && (
                                                        <div className="mt-3 p-3 bg-muted/30 rounded border text-sm">
                                                            <p className="font-semibold mb-1">Explanation:</p>
                                                            <p className="text-muted-foreground">{qa.explanation}</p>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
