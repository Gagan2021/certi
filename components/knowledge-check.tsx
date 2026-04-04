"use client";

import { CheckCircle2, ChevronDown, HelpCircle } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface KnowledgeCheckProps {
    question: string;
    options: string[];
    answer: string;
    explanation?: string;
}

export function KnowledgeCheck({ question, options, answer, explanation }: KnowledgeCheckProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="my-8 rounded-xl border border-border/50 bg-secondary/5 overflow-hidden shadow-sm transition-all duration-300 hover:shadow-md">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-4 bg-secondary/10 hover:bg-secondary/20 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-primary/10 text-primary">
                        <HelpCircle className="w-5 h-5" />
                    </div>
                    <span className="font-semibold text-lg text-foreground">Knowledge Check</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{isOpen ? "Hide Answer" : "Test Your Knowledge"}</span>
                    <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isOpen && "rotate-180")} />
                </div>
            </button>

            <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                <div className="overflow-hidden">
                    <div className="p-6 pt-2">
                        <h3 className="text-lg font-medium mb-4 text-foreground/90">{question}</h3>

                        {options && options.length > 0 && (
                            <ul className="space-y-3 mb-6">
                                {options.map((option, idx) => (
                                    <li key={idx} className="flex items-start gap-3 p-3 rounded-lg border border-transparent hover:border-border/50 bg-background/50 hover:bg-background transition-colors">
                                        <span className="flex-none mt-0.5 w-6 h-6 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center text-xs font-bold">
                                            {String.fromCharCode(65 + idx)}
                                        </span>
                                        <span className="text-muted-foreground">{option}</span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-none" />
                                <div className="text-sm">
                                    <p className="font-bold text-green-700 dark:text-green-300 mb-1">
                                        Correct Answer: {answer}
                                    </p>
                                    {explanation && (
                                        <p className="text-green-800/80 dark:text-green-200/80 leading-relaxed">
                                            {explanation}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
