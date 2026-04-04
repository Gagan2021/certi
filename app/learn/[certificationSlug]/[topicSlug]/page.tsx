import { prisma } from "@/lib/prisma";
import ReactMarkdown from "react-markdown";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { KnowledgeCheck } from "@/components/knowledge-check";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import Mermaid from "@/components/mermaid";

interface TopicBlogPageProps {
    params: Promise<{
        certificationSlug: string;
        topicSlug: string;
    }>;
}

export default async function TopicBlogPage({ params }: TopicBlogPageProps) {
    const { certificationSlug, topicSlug } = await params;

    const blog = await prisma.blog.findFirst({
        where: {
            certification: { slug: certificationSlug },
            topic: { slug: topicSlug },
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
                slug: topicSlug,
                certification: { slug: certificationSlug }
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
                {(() => {
                    // Split content by Knowledge Check details blocks to handle them specifically
                    const parts = blog.content.split(/(<details[\s\S]*?<\/details>)/g);
                    return parts.map((part, index) => {
                        // Convert ALL <details> tags into the KnowledgeCheck UI for consistency and style
                        if (part.trim().startsWith("<details")) {

                            // -- Strategy 2: Plain Text Parsing (Fallback for old/legacy blobs) --
                            const plainContent = part.replace(/<[^>]+>/g, "").trim();

                            // Attempt to extract Summary text specifically
                            const summaryMatch = part.match(/<summary[^>]*>(.*?)<\/summary>/s);
                            const rawSummary = summaryMatch ? summaryMatch[1].replace(/<[^>]+>/g, "").trim() : "Knowledge Check";

                            // Extract body content (everything after summary)
                            const bodyContent = part.replace(/<summary[\s\S]*?<\/summary>/, "").replace(/<\/?details[^>]*>/g, "").trim();

                            // Parse the body content line by line to support multiple questions
                            const lines = bodyContent.split(/\n+/).map(l => l.trim()).filter(l => l);

                            interface ParsedQuestion {
                                question: string;
                                options: string[];
                                answer: string;
                                explanation: string;
                            }

                            const parsedQuestions: ParsedQuestion[] = [];
                            let currentQ: ParsedQuestion | null = null;

                            // Helper to finalize a question before starting a new one
                            const finalizeQuestion = () => {
                                if (currentQ) {
                                    if (!currentQ.answer) {
                                        currentQ.answer = "Reveal to see details";
                                        currentQ.explanation = "See options above.";
                                    }
                                    parsedQuestions.push(currentQ);
                                }
                            };

                            const bodyStartsWithNumber = /^[1-9]\./.test(lines[0] || "");

                            if (!bodyStartsWithNumber) {
                                currentQ = {
                                    question: rawSummary,
                                    options: [],
                                    answer: "",
                                    explanation: ""
                                };
                            }

                            for (const line of lines) {
                                const isNewQuestionNumber = /^[0-9]+\.\s/.test(line);
                                const isOption = /^[a-eA-E][\)\.]\s/.test(line) || /^-\s/.test(line);
                                const isAnswer = /^Correct Answer:/i.test(line) || /^Answer:/i.test(line);

                                if (isNewQuestionNumber) {
                                    finalizeQuestion();
                                    currentQ = {
                                        question: line,
                                        options: [],
                                        answer: "",
                                        explanation: ""
                                    };
                                } else if (isOption) {
                                    if (!currentQ) {
                                        currentQ = { question: rawSummary, options: [], answer: "", explanation: "" };
                                    }
                                    currentQ.options.push(line);
                                } else if (isAnswer) {
                                    if (currentQ) {
                                        currentQ.answer = line.replace(/^Correct Answer:|Answer:/i, "").trim();
                                        currentQ.explanation = currentQ.answer;
                                    }
                                } else {
                                    if (currentQ && currentQ.options.length === 0) {
                                        currentQ.question += " " + line;
                                    } else {
                                        if (line.length > 10 && line.endsWith("?")) {
                                            finalizeQuestion();
                                            currentQ = {
                                                question: line,
                                                options: [],
                                                answer: "",
                                                explanation: ""
                                            };
                                        }
                                    }
                                }
                            }
                            finalizeQuestion();

                            if (parsedQuestions.length > 0) {
                                return (
                                    <div key={index} className="space-y-6 my-8">
                                        {parsedQuestions.map((q, idx) => (
                                            <KnowledgeCheck
                                                key={idx}
                                                question={q.question}
                                                options={q.options}
                                                answer={q.answer}
                                                explanation={q.explanation}
                                            />
                                        ))}
                                    </div>
                                );
                            }

                            // -- Strategy 3: Just a simple Detail/Reveal (The "catch-all") --
                            const cleanBody = bodyContent.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

                            return (
                                <div key={index} className="my-8">
                                    <KnowledgeCheck
                                        question={rawSummary}
                                        options={[]}
                                        answer={"Detailed Answer Below"}
                                        explanation={cleanBody}
                                    />
                                </div>
                            );
                        }

                        // Standard Markdown Rendering
                        return (
                            <ReactMarkdown
                                key={index}
                                remarkPlugins={[remarkGfm]}
                                rehypePlugins={[rehypeRaw]}
                                components={{
                                    code({ className, children, ...props }: any) {
                                        const match = /language-(\w+)/.exec(className || "");

                                        if (!match) {
                                            return (
                                                <code className="bg-secondary px-1.5 py-0.5 rounded text-sm font-mono text-primary font-bold" {...props}>
                                                    {children}
                                                </code>
                                            );
                                        }

                                        // If it is mermaid, return standard code block so PRE can intercept it
                                        if (match[1] === "mermaid") {
                                            return <code className={className} {...props}>{children}</code>;
                                        }

                                        return (
                                            <SyntaxHighlighter
                                                style={vscDarkPlus}
                                                language={match[1]}
                                                PreTag="div"
                                                className="rounded-md border my-4 !bg-[#1e1e1e] text-sm leading-relaxed"
                                                showLineNumbers={true}
                                                {...props}
                                            >
                                                {String(children).replace(/\n$/, "")}
                                            </SyntaxHighlighter>
                                        );
                                    },
                                    pre: (props: any) => {
                                        const { children } = props;
                                        // Robust check for Mermaid
                                        if (children && children.props && (
                                            children.props.className?.includes("language-mermaid") ||
                                            children.props.className === "mermaid"
                                        )) {
                                            return <Mermaid chart={String(children.props.children).replace(/\n$/, '')} />;
                                        }
                                        return <div className="not-prose">{children}</div>;
                                    },
                                    h2: ({ children }) => <h2 className="text-2xl font-bold mt-8 mb-4 border-b pb-2">{children}</h2>,
                                    h3: ({ children }) => <h3 className="text-xl font-semibold mt-6 mb-3">{children}</h3>,
                                    ul: ({ children }) => <ul className="list-disc pl-6 space-y-2 my-4">{children}</ul>,
                                    ol: ({ children }) => <ol className="list-decimal pl-6 space-y-2 my-4">{children}</ol>,
                                    blockquote: ({ children }) => <blockquote className="border-l-4 border-primary pl-4 py-1 my-6 bg-secondary/10 italic rounded-r-lg">{children}</blockquote>,
                                    a: ({ href, children }) => <a href={href} className="text-primary hover:underline font-medium" target="_blank" rel="noopener noreferrer">{children}</a>,
                                    img: (props: any) => <img {...props} className="rounded-lg shadow-md my-6 w-full max-h-[500px] object-cover" />,
                                }}
                            >
                                {part}
                            </ReactMarkdown>
                        );
                    });
                })()}
            </article>

            <div className="border-t pt-8 mt-12 text-sm text-muted-foreground">
                <p>Part of the {blog.certification?.name} - {blog.topic?.name} Curriculum</p>
            </div>
        </div>
    );
}
