"use client";

import { ArrowLeft, List, ArrowUp } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface BlogMobileNavProps {
    categorySlug: string;
}

export function BlogMobileNav({ categorySlug }: BlogMobileNavProps) {
    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="fixed bottom-8 left-6 right-6 bg-primary text-primary-foreground border-border shadow-2xl rounded-full p-3 flex justify-between items-center z-[100]">
            <Link href={`/blogs/${categorySlug}`} className="flex flex-col items-center justify-center">
                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary-foreground hover:text-white/80 transition-colors">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
            </Link>

            <div className="w-[1px] h-6 bg-primary-foreground/20"></div>

            <Link href="/blogs" className="flex flex-col items-center justify-center">
                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary-foreground hover:text-white/80 transition-colors">
                    <List className="h-5 w-5" />
                </Button>
            </Link>

            <div className="w-[1px] h-6 bg-primary-foreground/20"></div>

            <div className="flex flex-col items-center justify-center">
                <Button variant="ghost" size="icon" className="h-10 w-10 text-primary-foreground hover:text-white/80 transition-colors" onClick={scrollToTop}>
                    <ArrowUp className="h-5 w-5" />
                </Button>
            </div>
        </div>
    );
}
