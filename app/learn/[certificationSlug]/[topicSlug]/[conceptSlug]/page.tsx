import { prisma } from "@/lib/prisma";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Info, Hash, Terminal, BookOpen, Clock } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KnowledgeCheck } from "@/components/knowledge-check";
import { AutoProgressTracker } from "@/components/learn/auto-progress-tracker";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import Mermaid from "@/components/mermaid";

export default async function ConceptBlogPage({ params }: { params: Promise<{ certificationSlug: string; topicSlug: string; conceptSlug: string }> }) {
    const { certificationSlug, topicSlug, conceptSlug } = await params;
    
    const blog = await prisma.blog.findFirst({
        where: {
            certification: { slug: certificationSlug },
            topic: { slug: topicSlug },
            concept: { slug: conceptSlug },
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
                slug: conceptSlug,
                topic: {
                    slug: topicSlug,
                    certification: { slug: certificationSlug }
                }
            }
        });

        if (concept) {
            return (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <BookOpen className="w-16 h-16 text-muted-foreground mb-4" />
                    <h1 className="text-3xl font-bold mb-4">{concept.name}</h1>
                    <p className="text-xl text-muted-foreground">Detailed content coming soon.</p>
                </div>
            );
        }
        notFound();
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Auto-track progress when user views this page */}
            {blog.certificationId && blog.topicId && (
                <AutoProgressTracker
                    certificationId={blog.certificationId}
                    topicId={blog.topicId}
                    conceptId={blog.conceptId ?? undefined}
                    blogId={blog.id}
                />
            )}
            
            {/* Navigation */}
            <div className="flex items-center justify-between">
                <Link href={`/learn/${certificationSlug}/${topicSlug}`}>
                    <Button variant="ghost" size="sm" className="gap-2">
                        <ArrowLeft className="w-4 h-4" />
                        Back to {blog.topic?.name}
                    </Button>
                </Link>
                <Badge variant="outline" className="gap-1">
                    <BookOpen className="w-3 h-3" />
                    Concept
                </Badge>
            </div>

            {/* Header */}
            <div className="space-y-6">
                <div className="space-y-4">
                    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                        {blog.title}
                    </h1>
                    {blog.description && (
                        <p className="text-xl text-muted-foreground leading-relaxed">
                            {blog.description}
                        </p>
                    )}
                </div>
                <Separator />
            </div>

            {/* Content */}
            <article className="prose prose-slate dark:prose-invert max-w-none pb-20 prose-headings:scroll-mt-20">
                {(() => {
                    // Split content by Knowledge Check details blocks
                    const parts = blog.content.split(/(<details[\s\S]*?<\/details>)/g);
                    return parts.map((part: string, index: number) => {
                        // Convert <details> tags into KnowledgeCheck UI
                        if (part.trim().startsWith("<details")) {
                            // Strategy 1: Try to extract structured data from HTML with better cleaning
                            const questionMatch = part.match(/<p[^>]*class="[^"]*font-semibold[^"]*"[^>]*>(.*?)<\/p>/s) ||
                                part.match(/<p[^>]*>(.*?)<\/p>/s);
                            
                            const answerMatch = part.match(/✅\s*Correct Answer:\s*(.*?)(?:<\/p>|<\/div>|$)/s) ||
                                part.match(/Correct Answer:\s*(.*?)(?:<\/p>|<\/div>|$)/s);
                            
                            const optionsMatch = part.match(/<ul[\s\S]*?<\/ul>/);
                            
                            if (questionMatch && answerMatch) {
                                // Clean question - remove ALL HTML tags and entities
                                const question = questionMatch[1]
                                    .replace(/<[^>]+>/g, "")
                                    .replace(/&nbsp;/g, " ")
                                    .replace(/&quot;/g, '"')
                                    .replace(/&amp;/g, "&")
                                    .replace(/&lt;/g, "<")
                                    .replace(/&gt;/g, ">")
                                    .trim();
                                
                                // Clean answer text
                                const fullAnswerText = answerMatch[1]
                                    .replace(/<[^>]+>/g, "")
                                    .replace(/&nbsp;/g, " ")
                                    .replace(/&quot;/g, '"')
                                    .replace(/&amp;/g, "&")
                                    .replace(/&lt;/g, "<")
                                    .replace(/&gt;/g, ">")
                                    .trim();
                                
                                const dashIndex = fullAnswerText.indexOf(" - ");
                                const answer = dashIndex > 0 ? fullAnswerText.substring(0, dashIndex).trim() : fullAnswerText;
                                const explanation = dashIndex > 0 ? fullAnswerText.substring(dashIndex + 3).trim() : fullAnswerText;
                                
                                const options: string[] = [];
                                if (optionsMatch) {
                                    const optionRegex = /<li[^>]*>(.*?)<\/li>/gs;
                                    let m;
                                    while ((m = optionRegex.exec(optionsMatch[0])) !== null) {
                                        const cleanOption = m[1]
                                            .replace(/<[^>]+>/g, "")
                                            .replace(/&nbsp;/g, " ")
                                            .replace(/&quot;/g, '"')
                                            .replace(/&amp;/g, "&")
                                            .replace(/&lt;/g, "<")
                                            .replace(/&gt;/g, ">")
                                            .trim();
                                        if (cleanOption && cleanOption.length > 0) options.push(cleanOption);
                                    }
                                }
                                
                                // Only render if we have valid data
                                if (question && answer) {
                                    return (
                                        <div key={index} className="my-8">
                                            <KnowledgeCheck
                                                question={question}
                                                options={options}
                                                answer={answer}
                                                explanation={explanation}
                                            />
                                        </div>
                                    );
                                }
                            }

                            // Strategy 2: Fallback - Skip rendering if parsing fails
                            // Don't show raw HTML or unparsed content
                            console.warn("Knowledge check parsing failed for:", part.substring(0, 100));
                            return null;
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
                                        if (children && children.props && (
                                            children.props.className?.includes("language-mermaid") ||
                                            children.props.className === "mermaid"
                                        )) {
                                            return <Mermaid chart={String(children.props.children).replace(/\n$/, '')} />;
                                        }
                                        return <div className="not-prose">{children}</div>;
                                    },
                                    h1: ({ node, ...props }) => (
                                        <div className="mt-12 mb-6 group">
                                            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-3" {...props} />
                                            <Separator className="mt-4 bg-primary/20 h-1 w-20 rounded-full" />
                                        </div>
                                    ),
                                    h2: ({ node, ...props }) => (
                                        <div className="mt-10 mb-5 flex items-center gap-3 group">
                                            <div className="h-8 w-1.5 bg-primary rounded-full" />
                                            <h2 className="text-2xl font-bold tracking-tight text-foreground/90" {...props} />
                                        </div>
                                    ),
                                    h3: ({ node, ...props }) => (
                                        <h3 className="text-xl font-semibold mt-8 mb-3 text-foreground/80 flex items-center gap-2" {...props}>
                                            <Hash className="w-4 h-4 text-muted-foreground opacity-50" />
                                            {props.children}
                                        </h3>
                                    ),
                                    p: ({ node, ...props }) => {
                                        // Extract text content from children (could be array or string)
                                        let content = "";
                                        if (typeof props.children === "string") {
                                            content = props.children;
                                        } else if (Array.isArray(props.children)) {
                                            content = props.children.map(child => 
                                                typeof child === "string" ? child : ""
                                            ).join("");
                                        } else {
                                            content = String(props.children || "");
                                        }
                                        
                                        // Check for code blocks with language prefix
                                        // Pattern 1: "text: javascript code" OR Pattern 2: "javascript code" (starts with language)
                                        const codeMatchWithColon = content.match(/^(.*?:\s*)(javascript|python|java|typescript|jsx|tsx|css|html|json|sql|bash|shell|yaml|xml|php|ruby|go|rust|c\+\+|csharp|swift)\s+(.+)$/is);
                                        const codeMatchDirect = !codeMatchWithColon && content.match(/^(javascript|python|java|typescript|jsx|tsx|css|html|json|sql|bash|shell|yaml|xml|php|ruby|go|rust|c\+\+|csharp|swift)\s+(.+)$/is);
                                        
                                        const codeMatch = codeMatchWithColon || codeMatchDirect;
                                        
                                        if (codeMatch) {
                                            let textBefore = "";
                                            let language = "";
                                            let remainingContent = "";
                                            
                                            if (codeMatchWithColon) {
                                                textBefore = codeMatch[1].trim();
                                                language = codeMatch[2].toLowerCase();
                                                remainingContent = codeMatch[3].trim();
                                            } else {
                                                // Direct match - no text before
                                                language = codeMatch[1].toLowerCase();
                                                remainingContent = codeMatch[2].trim();
                                            }
                                            
                                            // Try to find where code ends - look for patterns like:
                                            // 1. Semicolon followed by comma and text with colon (e.g., "; }, type:")
                                            // 2. Closing brace/bracket followed by comma and text
                                            let code = remainingContent;
                                            let textAfter = "";
                                            
                                            // Look for end of code block patterns
                                            const endPatterns = [
                                                /^(.*?[;}]\s*\}?\s*),\s+(\w+:)/,  // matches "; }, type:" or "}), type:"
                                                /^(.*?[;}]\s*)\s*,\s+(\w+:)/,      // matches "; , type:"
                                            ];
                                            
                                            for (const pattern of endPatterns) {
                                                const match = remainingContent.match(pattern);
                                                if (match) {
                                                    code = match[1].trim();
                                                    textAfter = remainingContent.substring(match[1].length).trim();
                                                    break;
                                                }
                                            }
                                            
                                            // Check if textAfter looks like code (starts with var, function, const, let, etc.)
                                            const isTextAfterCode = textAfter && /^(var|const|let|function|class|if|for|while|return|import|export)\s+/i.test(textAfter);
                                            
                                            return (
                                                <>
                                                    {textBefore && <p className="leading-7 text-muted-foreground mb-5 text-base">{textBefore}</p>}
                                                    <SyntaxHighlighter
                                                        style={vscDarkPlus}
                                                        language={language}
                                                        PreTag="div"
                                                        className="rounded-md border my-4 !bg-[#1e1e1e] text-sm leading-relaxed"
                                                        showLineNumbers={true}
                                                    >
                                                        {isTextAfterCode ? remainingContent : code}
                                                    </SyntaxHighlighter>
                                                    {textAfter && !isTextAfterCode && <p className="leading-7 text-muted-foreground mb-5 text-base">{textAfter}</p>}
                                                </>
                                            );
                                        }
                                        
                                        // COMPREHENSIVE CODE DETECTION - Handle AI mistakes
                                        // Check if paragraph looks like code without language keyword
                                        const codePatterns = [
                                            // Variable declarations
                                            /^(var|const|let)\s+\w+\s*[=;]/,
                                            // Function declarations
                                            /^function\s+\w+\s*\(/,
                                            /^\w+\s*=\s*function\s*\(/,
                                            /^\w+\s*=\s*\([^)]*\)\s*=>/,
                                            // Class declarations
                                            /^class\s+\w+/,
                                            // Control flow
                                            /^(if|while|for)\s*\(/,
                                            // Method calls with dots and parentheses
                                            /^\w+\.\w+\([^)]*\)/,
                                            // Multiple statements with semicolons
                                            /.*;.*;\s*$/,
                                            // Common code patterns: gr.addQuery, gs.info, etc.
                                            /^(gr|gs|current|previous)\.\w+\(/,
                                        ];
                                        
                                        const looksLikeCode = codePatterns.some(pattern => pattern.test(content.trim()));
                                        
                                        if (looksLikeCode) {
                                            return (
                                                <SyntaxHighlighter
                                                    style={vscDarkPlus}
                                                    language="javascript"
                                                    PreTag="div"
                                                    className="rounded-md border my-4 !bg-[#1e1e1e] text-sm leading-relaxed"
                                                    showLineNumbers={true}
                                                >
                                                    {content}
                                                </SyntaxHighlighter>
                                            );
                                        }
                                        
                                        // Check if content contains "mermaid" keyword followed by flowchart/graph
                                        if (content.includes("mermaid") && (content.includes("flowchart") || content.includes("graph"))) {
                                            // Find the position where mermaid starts
                                            const mermaidIndex = content.search(/mermaid\s*(?:flowchart|graph)/i);
                                            
                                            if (mermaidIndex !== -1) {
                                                // Split into text before and mermaid code
                                                const textBefore = content.substring(0, mermaidIndex).trim();
                                                const mermaidCode = content.substring(mermaidIndex).replace(/^mermaid\s*/i, "").trim();
                                                
                                                return (
                                                    <>
                                                        {textBefore && <p className="leading-7 text-muted-foreground mb-5 text-base">{textBefore}</p>}
                                                        <Mermaid chart={mermaidCode} />
                                                    </>
                                                );
                                            }
                                        }
                                        
                                        // Check if it starts with mermaid (original logic)
                                        if (content.trim().startsWith("mermaid") || content.trim().startsWith("mermaidflowchart")) {
                                            const mermaidCode = content.replace(/^mermaid\s*/i, "").trim();
                                            if (mermaidCode) {
                                                return <Mermaid chart={mermaidCode} />;
                                            }
                                        }
                                        
                                        return <p className="leading-7 text-muted-foreground mb-5 text-base" {...props} />;
                                    },
                                    ul: ({ node, ...props }) => (
                                        <ul className="my-6 space-y-2" {...props} />
                                    ),
                                    ol: ({ node, ...props }) => (
                                        <ol className="my-6 space-y-2 list-decimal list-inside marker:text-primary marker:font-bold" {...props} />
                                    ),
                                    li: ({ node, ...props }) => {
                                        return (
                                            <li className="flex items-start gap-2.5 text-muted-foreground leading-relaxed my-1">
                                                <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                                                <span>{props.children}</span>
                                            </li>
                                        );
                                    },
                                    strong: ({ node, ...props }) => (
                                        <strong className="font-bold text-foreground bg-primary/5 px-1.5 py-0.5 rounded border border-primary/10" {...props} />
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
                                    a: ({ href, children }) => (
                                        <a 
                                            href={href} 
                                            className="text-primary hover:underline font-medium underline-offset-4 decoration-2" 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                        >
                                            {children}
                                        </a>
                                    ),
                                    img: (props: any) => (
                                        <img 
                                            {...props} 
                                            className="rounded-xl shadow-xl my-8 w-full border border-border" 
                                        />
                                    ),
                                }}
                            >
                                {part}
                            </ReactMarkdown>
                        );
                    });
                })()}
            </article>

            {/* Footer */}
            <div className="border-t pt-8 mt-12 text-sm text-muted-foreground flex items-center justify-between">
                <p>Module: {blog.topic?.name} | Concept: {blog.concept?.name}</p>
                <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    <span>Updated: {new Date(blog.updatedAt).toLocaleDateString()}</span>
                </div>
            </div>
        </div>
    );
}
