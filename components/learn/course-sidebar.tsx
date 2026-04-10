"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Book, FileText, CheckCircle2, Circle, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

interface CourseSidebarProps {
    certification: {
        name: string;
        slug: string;
    };
    topics: Array<{
        id: string;
        name: string;
        slug: string;
        concepts: Array<{
            id: string;
            name: string;
            slug: string;
        }>;
    }>;
    completedItems?: Set<string>;
}

export function CourseSidebar({ certification, topics, completedItems = new Set() }: CourseSidebarProps) {
    const pathname = usePathname();
    const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set(topics.map(t => t.id)));

    const toggleTopic = (topicId: string) => {
        setExpandedTopics(prev => {
            const next = new Set(prev);
            if (next.has(topicId)) {
                next.delete(topicId);
            } else {
                next.add(topicId);
            }
            return next;
        });
    };

    const isTopicCompleted = (topic: typeof topics[0]) => {
        const topicPath = `/learn/${certification.slug}/${topic.slug}`;
        const allPaths = [topicPath, ...topic.concepts.map(c => `${topicPath}/${c.slug}`)];
        return allPaths.every(path => completedItems.has(path));
    };

    const isConceptCompleted = (topicSlug: string, conceptSlug: string) => {
        return completedItems.has(`/learn/${certification.slug}/${topicSlug}/${conceptSlug}`);
    };

    return (
        <div className="w-72 border-r bg-gradient-to-b from-muted/30 to-background h-[calc(100vh-4rem)] sticky top-16 hidden md:block flex-shrink-0 shadow-sm">
            <div className="p-5 border-b bg-gradient-to-r from-primary/5 to-primary/10">
                <h2 className="font-bold text-lg truncate" title={certification.name}>
                    {certification.name}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">Interactive Course</p>
            </div>
            <div className="h-[calc(100vh-10rem)] overflow-y-auto">
                <div className="p-4 space-y-3">
                    {topics.map((topic) => {
                        const isExpanded = expandedTopics.has(topic.id);
                        const topicCompleted = isTopicCompleted(topic);
                        const topicPath = `/learn/${certification.slug}/${topic.slug}`;
                        const isTopicActive = pathname === topicPath;

                        return (
                            <div key={topic.id} className="space-y-1">
                                <div className={cn(
                                    "rounded-lg transition-all duration-200",
                                    isTopicActive && "bg-primary/10 ring-2 ring-primary/20"
                                )}>
                                    <div className="flex items-center gap-2 p-2">
                                        <button
                                            onClick={() => toggleTopic(topic.id)}
                                            className="p-1 hover:bg-secondary rounded transition-colors"
                                        >
                                            {isExpanded ? (
                                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                            ) : (
                                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                            )}
                                        </button>
                                        {topicCompleted ? (
                                            <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                                        ) : (
                                            <Circle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                        )}
                                        <Book className="h-4 w-4 text-primary flex-shrink-0" />
                                        <Link
                                            href={topicPath}
                                            className={cn(
                                                "flex-1 text-sm font-semibold hover:text-primary transition-colors truncate",
                                                isTopicActive ? "text-primary" : "text-foreground"
                                            )}
                                            title={topic.name}
                                        >
                                            {topic.name}
                                        </Link>
                                    </div>
                                </div>
                                {isExpanded && topic.concepts.length > 0 && (
                                    <div className="ml-8 space-y-1 border-l-2 border-primary/20 pl-3 py-1">
                                        {topic.concepts.map(concept => {
                                            const conceptPath = `/learn/${certification.slug}/${topic.slug}/${concept.slug}`;
                                            const isConceptActive = pathname === conceptPath;
                                            const conceptCompleted = isConceptCompleted(topic.slug, concept.slug);

                                            return (
                                                <Link
                                                    key={concept.id}
                                                    href={conceptPath}
                                                    className={cn(
                                                        "flex items-center gap-2 py-2 px-3 rounded-md text-sm transition-all duration-200 group",
                                                        isConceptActive 
                                                            ? "bg-primary/10 text-primary font-medium ring-2 ring-primary/20" 
                                                            : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                                                    )}
                                                    title={concept.name}
                                                >
                                                    {conceptCompleted ? (
                                                        <CheckCircle2 className="h-3.5 w-3.5 text-green-600 flex-shrink-0" />
                                                    ) : (
                                                        <Circle className="h-3.5 w-3.5 flex-shrink-0" />
                                                    )}
                                                    <FileText className="h-3.5 w-3.5 flex-shrink-0 opacity-60 group-hover:opacity-100" />
                                                    <span className="truncate">{concept.name}</span>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
