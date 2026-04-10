"use client";

import { CheckCircle2, ChevronDown, HelpCircle, XCircle } from "lucide-react";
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
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [showAnswer, setShowAnswer] = useState(false);

    const handleRevealAnswer = () => {
        setShowAnswer(true);
    };

    const handleReset = () => {
        setSelectedOption(null);
        setShowAnswer(false);
    };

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
                    <span>{isOpen ? "Hide" : "Test Your Knowledge"}</span>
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
                                    <li 
                                        key={idx} 
                                        onClick={() => !showAnswer && setSelectedOption(idx)}
                                        className={cn(
                                            "flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer",
                                            selectedOption === idx 
                                                ? "border-primary bg-primary/5" 
                                                : "border-transparent hover:border-border/50 bg-background/50 hover:bg-background",
                                            showAnswer && "cursor-default"
                                        )}
                                    >
                                        <span className={cn(
                                            "flex-none mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                                            selectedOption === idx 
                                                ? "bg-primary text-primary-foreground" 
                                                : "bg-secondary text-secondary-foreground"
                                        )}>
                                            {String.fromCharCode(65 + idx)}
                                        </span>
                                        <span className="text-muted-foreground">{option}</span>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {!showAnswer && (
                            <button
                                onClick={handleRevealAnswer}
                                disabled={selectedOption === null && options.length > 0}
                                className={cn(
                                    "w-full py-2 px-4 rounded-lg font-medium transition-colors",
                                    selectedOption !== null || options.length === 0
                                        ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                        : "bg-secondary text-secondary-foreground cursor-not-allowed opacity-50"
                                )}
                            >
                                {options.length > 0 ? "Reveal Answer" : "Show Answer"}
                            </button>
                        )}

                        {showAnswer && (
                            <div className="space-y-4">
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
                                
                                <button
                                    onClick={handleReset}
                                    className="w-full py-2 px-4 rounded-lg font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                                >
                                    Try Again
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
