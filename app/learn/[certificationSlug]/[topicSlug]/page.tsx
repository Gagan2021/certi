import { prisma } from "@/lib/prisma";
import ReactMarkdown from "react-markdown";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function TopicBlogPage({ params }: { params: { certificationSlug: string; topicSlug: string } }) {
    const blog = await prisma.blog.findFirst({
        where: {
            certification: { slug: params.certificationSlug },
            topic: { slug: params.topicSlug },
            conceptId: null, // Ensure it's the topic overview, not a concept blog
            status: "published",
        },
        include: {
            topic: true,
            certification: true
        }
    });

    if (!blog) {
        // If blog is missing but topic exists, show placeholder
        const topic = await prisma.topic.findFirst({
            where: {
                slug: params.topicSlug,
                certification: { slug: params.certificationSlug }
            }
        });

        if (topic) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <h1 className="text-3xl font-bold mb-4">{topic.name}</h1>
                    <p className="text-xl text-muted-foreground">Content is being generated for this topic.</p>
                </div>
            );
        }

        notFound();
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="space-y-4 border-b pb-8">
                <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">{blog.title}</h1>
                {blog.description && <p className="text-xl text-muted-foreground">{blog.description}</p>}
            </div>

            <article className="prose prose-slate dark:prose-invert max-w-none">
                <ReactMarkdown
                    components={{
                        h1: ({ node, ...props }) => <h1 className="text-3xl font-bold mt-8 mb-4 border-b pb-2" {...props} />,
                        h2: ({ node, ...props }) => <h2 className="text-2xl font-semibold mt-8 mb-4" {...props} />,
                        h3: ({ node, ...props }) => <h3 className="text-xl font-semibold mt-6 mb-3" {...props} />,
                        code: ({ node, ...props }) => {
                            const { children, className, ...rest } = props;
                            const match = /language-(\w+)/.exec(className || "");
                            return match ? (
                                <div className="my-6 rounded-md overflow-hidden bg-[#1e1e1e] text-[#d4d4d4] shadow-lg border border-slate-700">
                                    <div className="flex items-center justify-between px-4 py-2 bg-[#2d2d2d] border-b border-slate-700">
                                        <span className="text-xs font-mono text-slate-400 lowercase">{match[1]}</span>
                                        <div className="flex gap-1.5">
                                            <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]"></div>
                                            <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]"></div>
                                            <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f]"></div>
                                        </div>
                                    </div>
                                    <div className="p-4 overflow-x-auto">
                                        <code className="font-mono text-sm leading-relaxed" {...rest}>{children}</code>
                                    </div>
                                </div>
                            ) : (
                                <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono text-primary font-medium" {...rest}>{children}</code>
                            );
                        }
                    }}
                >
                    {blog.content}
                </ReactMarkdown>
            </article>

            <div className="border-t pt-8 mt-12 text-sm text-muted-foreground">
                <p>Part of the {blog.certification?.name} - {blog.topic?.name} Curriculum</p>
            </div>
        </div>
    );
}
