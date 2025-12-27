import { prisma } from "@/lib/prisma";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, AlertCircle, Info, Hash, Terminal } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

export default async function ConceptBlogPage({ params }: { params: { certificationSlug: string; topicSlug: string; conceptSlug: string } }) {
    const blog = await prisma.blog.findFirst({
        where: {
            certification: { slug: params.certificationSlug },
            topic: { slug: params.topicSlug },
            concept: { slug: params.conceptSlug },
            status: "published",
        },
        include: {
            topic: true,
            certification: true,
            concept: true
        }
    });

    if (!blog) {
        const concept = await prisma.concept.findFirst({
            where: {
                slug: params.conceptSlug,
                topic: {
                    slug: params.topicSlug,
                    certification: { slug: params.certificationSlug }
                }
            }
        });

        if (concept) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <h1 className="text-3xl font-bold mb-4">{concept.name}</h1>
                    <p className="text-xl text-muted-foreground">Detailed content coming soon.</p>
                </div>
            );
        }
        notFound();
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div>
                <Link href={`/learn/${params.certificationSlug}/${params.topicSlug}`} className="text-sm text-muted-foreground hover:text-primary flex items-center mb-4">
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Back to {blog.topic?.name}
                </Link>
                <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl border-b pb-4 mb-4">{blog.title}</h1>
                {blog.description && <p className="text-xl text-muted-foreground">{blog.description}</p>}
            </div>

            <article className="prose prose-slate dark:prose-invert max-w-none pb-20">
                <ReactMarkdown
                    components={{
                        h1: ({ node, ...props }) => (
                            <div className="mt-12 mb-6 group">
                                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-3" {...props} />
                                <Separator className="mt-4 bg-primary/20 h-1 w-20 rounded-full" />
                            </div>
                        ),
                        h2: ({ node, ...props }) => (
                            <div className="mt-10 mb-5 flex items-center gap-2 group">
                                <div className="h-8 w-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                <h2 className="text-2xl font-bold tracking-tight text-foreground/90" {...props} />
                            </div>
                        ),
                        h3: ({ node, ...props }) => (
                            <h3 className="text-xl font-semibold mt-8 mb-3 text-foreground/80 flex items-center gap-2" {...props}>
                                <Hash className="w-4 h-4 text-muted-foreground opacity-50" />
                                {props.children}
                            </h3>
                        ),
                        p: ({ node, ...props }) => (
                            <p className="leading-7 text-muted-foreground mb-5 text-[1.05rem]" {...props} />
                        ),
                        ul: ({ node, ...props }) => (
                            <ul className="my-6 space-y-2" {...props} />
                        ),
                        ol: ({ node, ...props }) => (
                            <ol className="my-6 space-y-2 list-decimal list-inside marker:text-primary marker:font-bold" {...props} />
                        ),
                        li: ({ node, ...props }) => {
                            // Attempt to check if it's a "task" list or simplified bullet
                            return (
                                <li className="flex items-start gap-2.5 text-muted-foreground leading-relaxed my-1">
                                    <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                    <span>{props.children}</span>
                                </li>
                            );
                        },
                        strong: ({ node, ...props }) => (
                            <strong className="font-bold text-foreground bg-primary/5 px-1 py-0.5 rounded border border-primary/10" {...props} />
                        ),
                        blockquote: ({ node, ...props }) => (
                            <div className="my-8 overflow-hidden rounded-lg border-l-4 border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 p-6 shadow-sm">
                                <div className="flex items-start gap-3">
                                    <Info className="h-6 w-6 text-blue-500 flex-shrink-0 mt-1" />
                                    <div className="italic text-muted-foreground relative">
                                        {props.children}
                                    </div>
                                </div>
                            </div>
                        ),
                        code: ({ node, ...props }) => {
                            const { children, className, ...rest } = props;
                            const match = /language-(\w+)/.exec(className || "");
                            return match ? (
                                <div className="my-8 rounded-xl overflow-hidden bg-[#1e1e1e] shadow-2xl border border-slate-700/50 ring-1 ring-white/10 group">
                                    <div className="flex items-center justify-between px-4 py-3 bg-[#2d2d2d] border-b border-slate-700/50">
                                        <div className="flex items-center gap-3">
                                            <div className="flex gap-1.5">
                                                <div className="w-3 h-3 rounded-full bg-[#ff5f56] shadow-sm"></div>
                                                <div className="w-3 h-3 rounded-full bg-[#ffbd2e] shadow-sm"></div>
                                                <div className="w-3 h-3 rounded-full bg-[#27c93f] shadow-sm"></div>
                                            </div>
                                            <span className="text-xs font-mono text-slate-400 opacity-60 ml-2 border-l border-slate-600 pl-3">
                                                {match[1].toUpperCase()}
                                            </span>
                                        </div>
                                        <Terminal className="w-4 h-4 text-slate-500 opacity-50" />
                                    </div>
                                    <div className="relative">
                                        <div className="absolute top-2 right-2 p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                            <Badge variant="outline" className="text-xs bg-white/10 text-slate-300 border-none cursor-pointer hover:bg-white/20">Copy</Badge>
                                        </div>
                                        {/* @ts-ignore */}
                                        <SyntaxHighlighter
                                            {...rest}
                                            PreTag="div"
                                            language={match[1]}
                                            style={vscDarkPlus}
                                            customStyle={{ margin: 0, padding: '1.5rem', background: 'transparent', fontSize: '0.9rem', lineHeight: '1.6' }}
                                        >
                                            {String(children).replace(/\n$/, '')}
                                        </SyntaxHighlighter>
                                    </div>
                                </div>
                            ) : (
                                <code className="bg-primary/10 px-1.5 py-0.5 rounded text-sm font-mono text-primary font-semibold border border-primary/10 mx-1" {...rest}>{children}</code>
                            );
                        }
                    }}
                >
                    {blog.content}
                </ReactMarkdown>
            </article>

            <div className="border-t pt-8 mt-12 text-sm text-muted-foreground">
                <p>Module: {blog.topic?.name} | Concept: {blog.concept?.name}</p>
            </div>
        </div>
    );
}
