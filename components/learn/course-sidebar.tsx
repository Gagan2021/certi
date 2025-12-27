"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Book, FileText } from "lucide-react";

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
}

export function CourseSidebar({ certification, topics }: CourseSidebarProps) {
    const pathname = usePathname();

    return (
        <div className="w-64 border-r bg-muted/10 h-[calc(100vh-4rem)] sticky top-16 hidden md:block flex-shrink-0">
            <div className="p-4 border-b">
                <h2 className="font-semibold truncate" title={certification.name}>
                    {certification.name}
                </h2>
            </div>
            <div className="h-[calc(100vh-8rem)] overflow-y-auto">
                <div className="p-4 space-y-6">
                    {topics.map((topic) => (
                        <div key={topic.id} className="space-y-2">
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <Link
                                    href={`/learn/${certification.slug}/${topic.slug}`}
                                    className={cn(
                                        "hover:underline hover:text-primary transition-colors flex items-center gap-2 truncate",
                                        pathname === `/learn/${certification.slug}/${topic.slug}` && "text-primary"
                                    )}
                                >
                                    <Book className="h-4 w-4" />
                                    {topic.name}
                                </Link>
                            </h3>
                            {topic.concepts.length > 0 && (
                                <div className="ml-2 space-y-1 border-l pl-2">
                                    {topic.concepts.map(concept => (
                                        <Link
                                            key={concept.id}
                                            href={`/learn/${certification.slug}/${topic.slug}/${concept.slug}`}
                                            className={cn(
                                                "text-sm block py-1 text-muted-foreground hover:text-primary transition-colors truncate",
                                                pathname === `/learn/${certification.slug}/${topic.slug}/${concept.slug}` && "text-primary font-medium"
                                            )}
                                        >
                                            {concept.name}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
