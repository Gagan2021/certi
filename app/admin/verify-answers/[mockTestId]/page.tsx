"use client";

import { useState, useEffect, use } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle, XCircle, AlertTriangle, Play, ChevronLeft, Sparkles, Trash2, Edit, Save, X, Eye, EyeOff, RefreshCw } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Type definitions
interface QuestionOption {
    id: string;
    text: string;
    isCorrect: boolean;
    order: number;
    questionId: string;
    createdAt: Date;
}

interface Question {
    id: string;
    question: string;
    options: QuestionOption[];
    verificationStatus?: string | null;
    verificationNote?: string | null;
}

interface MockTestMeta {
    id: string;
    name: string;
    isPublished: boolean;
}

interface VerificationResult {
    id: string;
    status: 'correct' | 'incorrect' | 'ambiguous' | 'error';
    explanation: string;
    suggestedCorrection: string | null;
}

export default function VerifyMockTestPage({ params }: { params: Promise<{ mockTestId: string }> }) {
    // ... existing hooks ...
    const { mockTestId } = use(params);

    const [questions, setQuestions] = useState<Question[]>([]);
    const [mockTest, setMockTest] = useState<MockTestMeta | null>(null);
    const [loading, setLoading] = useState(true);
    const [verifying, setVerifying] = useState<string | null>(null);
    const [results, setResults] = useState<Record<string, VerificationResult>>({});

    const [isAuditingAll, setIsAuditingAll] = useState(false);
    const [auditProgress, setAuditProgress] = useState(0);

    const [editingQ, setEditingQ] = useState<Question | null>(null);
    const [regeneratingQ, setRegeneratingQ] = useState<string | null>(null);

    // ... existing useEffect and fetchQuestions ...
    useEffect(() => {
        fetchQuestions();
    }, [mockTestId]);

    const fetchQuestions = async () => {
        try {
            const res = await fetch(`/api/admin/mock-tests/${mockTestId}/questions`);
            if (res.ok) {
                const data = await res.json();
                setQuestions(data.questions);
                if (data.mockTest) {
                    setMockTest(data.mockTest);
                }

                // Initialize results from DB
                const initialResults: Record<string, VerificationResult> = {};
                data.questions.forEach((q: Question) => {
                    if (q.verificationStatus && q.verificationStatus !== 'pending') {
                        initialResults[q.id] = {
                            id: q.id, // Ensure id is present
                            status: q.verificationStatus as any,
                            explanation: q.verificationNote || "No explanation provided.",
                            suggestedCorrection: null
                        };
                    }
                });
                setResults(initialResults);
            }
        } catch (error) {
            console.error("Failed to fetch questions", error);
        } finally {
            setLoading(false);
        }
    };

    // ... existing verifyQuestion, handleAuditAll, handlePublish, handleRemove, handleSaveEdit ...
    const verifyQuestion = async (questionId: string) => {
        setVerifying(questionId);
        try {
            const res = await fetch("/api/admin/verify-answers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ questionId }),
            });
            const data = await res.json();
            if (data.results && data.results.length > 0) {
                setResults((prev) => ({ ...prev, [questionId]: data.results[0] }));
            }
        } catch (error) {
            console.error("Verification failed", error);
        } finally {
            setVerifying(null);
        }
    };

    const handleAuditAll = async () => {
        const pendingQuestions = questions.filter(q => !results[q.id] || results[q.id].status === 'error');
        if (pendingQuestions.length === 0) return;

        setIsAuditingAll(true);
        setAuditProgress(0);
        const BATCH_SIZE = 5;

        for (let i = 0; i < pendingQuestions.length; i += BATCH_SIZE) {
            const chunk = pendingQuestions.slice(i, i + BATCH_SIZE);
            const questionIds = chunk.map(q => q.id);

            try {
                const res = await fetch("/api/admin/verify-answers", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ questionIds }),
                });

                const data = await res.json();
                if (data.results) {
                    setResults(prev => {
                        const next = { ...prev };
                        data.results.forEach((r: VerificationResult) => {
                            next[r.id] = r;
                        });
                        return next;
                    });
                }
            } catch (e) {
                console.error("Batch failed", e);
            }

            setAuditProgress(((i + BATCH_SIZE) / pendingQuestions.length) * 100);
        }

        setIsAuditingAll(false);
    };

    const handlePublish = async () => {
        if (!mockTest) return;
        const newStatus = !mockTest.isPublished;
        const res = await fetch(`/api/admin/mock-tests/${mockTest.id}/publish`, {
            method: "PATCH",
            body: JSON.stringify({ isPublished: newStatus })
        });
        if (res.ok) {
            setMockTest({ ...mockTest, isPublished: newStatus });
        }
    };

    const handleRemove = async (qId: string) => {
        if (!confirm("Are you sure you want to remove this question?")) return;
        const res = await fetch(`/api/admin/mock-tests/${mockTestId}/modify-questions`, {
            method: "POST",
            body: JSON.stringify({ action: "remove", questionId: qId })
        });
        if (res.ok) {
            setQuestions(questions.filter(q => q.id !== qId));
        }
    };

    const handleSaveEdit = async () => {
        if (!editingQ) return;
        const res = await fetch(`/api/admin/questions/${editingQ.id}`, {
            method: "PUT",
            body: JSON.stringify({
                question: editingQ.question,
                options: editingQ.options,
                explanation: ""
            })
        });
        if (res.ok) {
            setQuestions(questions.map(q => q.id === editingQ.id ? editingQ : q));
            setEditingQ(null);
        }
    };

    const handleRegenerate = async (qId: string) => {
        setRegeneratingQ(qId);
        try {
            const res = await fetch(`/api/admin/questions/${qId}/regenerate`, {
                method: "POST"
            });
            if (res.ok) {
                const data = await res.json();
                if (data.question) {
                    // Update question in list
                    setQuestions(questions.map(q => q.id === qId ? data.question : q));

                    // Remove verification result as it needs re-verification
                    setResults(prev => {
                        const next = { ...prev };
                        delete next[qId];
                        return next;
                    });
                }
            }
        } catch (error) {
            console.error("Regeneration failed", error);
        } finally {
            setRegeneratingQ(null);
        }
    };

    return (
        <div className="space-y-8 max-w-5xl mx-auto w-full relative">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" asChild>
                        <Link href="/admin/verify-answers"><ChevronLeft className="w-5 h-5" /></Link>
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Audit Questions</h1>
                        <p className="text-muted-foreground">Verify accuracy of {questions.length} questions</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {mockTest && (
                        <Button
                            variant={mockTest.isPublished ? "outline" : "default"}
                            className={cn(mockTest.isPublished ? "border-green-600 text-green-700 bg-green-50" : "bg-black text-white hover:bg-slate-800")}
                            onClick={handlePublish}
                        >
                            {mockTest.isPublished ? <><Eye className="w-4 h-4 mr-2" /> Published</> : <><EyeOff className="w-4 h-4 mr-2" /> Publish Test</>}
                        </Button>
                    )}

                    {isAuditingAll && (
                        <div className="flex flex-col w-32 items-end">
                            <span className="text-xs text-muted-foreground">Processing...</span>
                            <div className="h-2 w-full bg-slate-100 rounded-full mt-1">
                                <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${Math.min(auditProgress, 100)}%` }} />
                            </div>
                        </div>
                    )}
                    <Button onClick={handleAuditAll} disabled={isAuditingAll || loading} variant="default" className="bg-indigo-600 hover:bg-indigo-700">
                        {isAuditingAll ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> stop</> : <><Sparkles className="w-4 h-4 mr-2" /> Audit All Pending</>}
                    </Button>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
            ) : (
                <div className="space-y-6">
                    {questions.map((q, idx) => {
                        const result = results[q.id];
                        const isVerifying = verifying === q.id;
                        const isRegenerating = regeneratingQ === q.id;

                        return (
                            <Card key={q.id} className={cn(
                                "border transition-all",
                                result?.status === "incorrect" ? "border-red-200 bg-red-50/50" :
                                    result?.status === "ambiguous" ? "border-amber-200 bg-amber-50/50" :
                                        result?.status === "correct" ? "border-green-200 bg-green-50/20" : "border-slate-200"
                            )}>
                                <CardHeader className="pb-2">
                                    <div className="flex justify-between items-start gap-4">
                                        <div className="font-semibold text-lg flex-1">
                                            <span className="text-muted-foreground mr-2">#{idx + 1}</span>
                                            {q.question}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Button size="icon" variant="ghost" title="Regenerate with AI" className="h-9 w-9 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" disabled={isRegenerating} onClick={() => handleRegenerate(q.id)}>
                                                {isRegenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                            </Button>
                                            <Button size="icon" variant="ghost" title="Edit Manually" className="h-9 w-9 text-slate-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => setEditingQ(q)}>
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button size="icon" variant="ghost" title="Remove Question" className="h-9 w-9 text-slate-400 hover:text-red-600 hover:bg-red-50" onClick={() => handleRemove(q.id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                    {result && (
                                        <div className="mt-2">
                                            <Badge variant="outline" className={cn(
                                                "uppercase tracking-wide font-bold",
                                                result.status === "correct" ? "text-green-600 border-green-200 bg-green-100" :
                                                    result.status === "incorrect" ? "text-red-600 border-red-200 bg-red-100" :
                                                        "text-amber-600 border-amber-200 bg-amber-100"
                                            )}>
                                                {result.status}
                                            </Badge>
                                        </div>
                                    )}
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid gap-2">
                                        {q.options.map((opt) => (
                                            <div key={opt.id} className={cn(
                                                "p-3 rounded-md text-sm border flex items-center justify-between",
                                                opt.isCorrect ? "bg-green-50 border-green-200 text-green-900 font-medium" : "bg-white border-slate-100 text-slate-600"
                                            )}>
                                                <span>{opt.text}</span>
                                                {opt.isCorrect && <CheckCircle className="w-4 h-4 text-green-600" />}
                                            </div>
                                        ))}
                                    </div>

                                    {result && result.status !== "correct" && (
                                        <div className="p-4 rounded-lg bg-white border border-slate-200 shadow-sm text-sm space-y-2">
                                            <div className="flex items-center gap-2 font-semibold text-slate-800">
                                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                                                AI Audit Report
                                            </div>
                                            <p className="text-slate-600">{result.explanation}</p>
                                            {result.suggestedCorrection && (
                                                <div className="mt-2 p-2 bg-slate-50 rounded border border-slate-100">
                                                    <span className="font-semibold text-slate-700">Suggestion:</span> {result.suggestedCorrection}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </CardContent>
                                <CardFooter className="pt-2 border-t bg-slate-50/50">
                                    <Button
                                        size="sm"
                                        variant={result ? "secondary" : "default"}
                                        onClick={() => verifyQuestion(q.id)}
                                        disabled={isVerifying}
                                        className="w-full sm:w-auto"
                                    >
                                        {isVerifying ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Verifying...</> :
                                            result ? "Re-verify" : <><Play className="w-4 h-4 mr-2" /> Verify Answer</>}
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Edit Modal */}
            {editingQ && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 space-y-6">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-bold">Edit Question</h2>
                                <Button size="icon" variant="ghost" onClick={() => setEditingQ(null)}><X className="w-5 h-5" /></Button>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Question Text</Label>
                                    <Textarea
                                        value={editingQ.question}
                                        onChange={(e) => setEditingQ({ ...editingQ, question: e.target.value })}
                                        rows={3}
                                    />
                                </div>
                                <div className="space-y-4">
                                    <Label>Options (Mark correct answer)</Label>
                                    {editingQ.options.map((opt, i) => (
                                        <div key={i} className="flex items-center gap-3">
                                            <div
                                                className={cn("w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer", opt.isCorrect ? "bg-green-600 border-green-600 text-white" : "border-slate-300")}
                                                onClick={() => {
                                                    const newOpts = editingQ.options.map((o, idx) => ({ ...o, isCorrect: idx === i }));
                                                    setEditingQ({ ...editingQ, options: newOpts });
                                                }}
                                            >
                                                {opt.isCorrect && <CheckCircle className="w-4 h-4" />}
                                            </div>
                                            <Input
                                                value={opt.text}
                                                onChange={(e) => {
                                                    const newOpts = [...editingQ.options];
                                                    newOpts[i] = { ...newOpts[i], text: e.target.value };
                                                    setEditingQ({ ...editingQ, options: newOpts });
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <Button variant="outline" onClick={() => setEditingQ(null)}>Cancel</Button>
                                <Button onClick={handleSaveEdit}><Save className="w-4 h-4 mr-2" /> Save Changes</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
