"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Folder } from "lucide-react";

interface SelectionListProps {
    items: {
        id: string;
        name: string;
        description?: string | null;
        count?: number;
        subLabel?: string;
    }[];
    type: "certification" | "topic";
    baseUrl: string;
    paramKey: string;
    currentParams?: Record<string, string>;
}

export function SelectionList({ items, type, baseUrl, paramKey, currentParams = {} }: SelectionListProps) {
    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
                // Construct query string
                const params = new URLSearchParams(currentParams);
                params.set(paramKey, item.id);
                const href = `${baseUrl}?${params.toString()}`;

                return (
                    <Link key={item.id} href={href} className="block transition-all hover:scale-[1.01]">
                        <Card className="h-full hover:border-primary cursor-pointer">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Folder className="h-5 w-5 text-primary" />
                                        <CardTitle className="text-lg">{item.name}</CardTitle>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                {item.description && (
                                    <CardDescription className="line-clamp-2 mb-2">
                                        {item.description}
                                    </CardDescription>
                                )}
                                <div className="flex items-center justify-between text-sm text-muted-foreground mt-2">
                                    <Badge variant="secondary">
                                        Select {type === "certification" ? "Certification" : "Topic"}
                                    </Badge>
                                    {item.count !== undefined && (
                                        <span>{item.count} items</span>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </Link>
                );
            })}
        </div>
    );
}
