import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar, Clock, ArrowLeft, Tag } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import Mermaid from "@/components/mermaid";
import { KnowledgeCheck } from "@/components/knowledge-check";
import { Navbar } from "@/components/navbar";

interface BlogPageProps {
  params: Promise<{
    categorySlug: string;
    blogSlug: string;
  }>;
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { blogSlug } = await params;
  const blog = await prisma.blog.findUnique({
    where: {
      slug: blogSlug,
    },
    include: {
      certification: true,
    },
  });

  if (!blog) {
    return {
      title: "Blog Not Found",
    };
  }

  const description = blog.content
    .slice(0, 160)
    .replace(/[#*`]/g, "")
    .trim() + "...";

  return {
    title: blog.title,
    description: description,
    openGraph: {
      title: blog.title,
      description: description,
      type: "article",
      publishedTime: blog.createdAt.toISOString(),
      modifiedTime: blog.updatedAt.toISOString(),
      images: blog.bannerImage ? [{ url: blog.bannerImage }] : [],
      authors: ["CertiPrep"],
    },
    twitter: {
      card: "summary_large_image",
      title: blog.title,
      description: description,
      images: blog.bannerImage ? [blog.bannerImage] : [],
    },
  };
}

export default async function BlogPage({ params }: BlogPageProps) {
  const { blogSlug } = await params;
  const blog = await prisma.blog.findUnique({
    where: {
      slug: blogSlug,
    },
    include: {
      certification: true,
    },
  });

  if (!blog) {
    notFound();
  }

  // Calculate read time (approx 200 words per minute)
  const wordCount = blog.content.split(/\s+/).length;
  const readTime = Math.ceil(wordCount / 200);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": blog.title,
    "description": blog.content.slice(0, 160).replace(/[#*`]/g, "").trim() + "...",
    "image": blog.bannerImage ? [blog.bannerImage] : [],
    "datePublished": blog.createdAt.toISOString(),
    "dateModified": blog.updatedAt.toISOString(),
    "author": [{
      "@type": "Organization",
      "name": "CertiPrep",
      "url": "https://certiprep.space"
    }]
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        
        <div className="container max-w-5xl mx-auto px-4 py-8 md:py-12">
          {/* Back Navigation */}
          <div className="mb-6">
            <Link href={blog.certification ? `/blogs/${blog.certification.slug}` : "/blogs"}>
              <Button variant="ghost" size="sm" className="gap-2 hover:gap-3 transition-all">
                <ArrowLeft className="w-4 h-4" />
                Back to {blog.certification?.name || "Blogs"}
              </Button>
            </Link>
          </div>

          {/* Article Header */}
          <article className="space-y-8">
            <header className="space-y-6">
              {/* Category Badge */}
              {blog.certification && (
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="gap-1.5">
                    <Tag className="w-3 h-3" />
                    {blog.certification.name}
                  </Badge>
                </div>
              )}

              {/* Title */}
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                {blog.title}
              </h1>

              {/* Metadata */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <time dateTime={blog.createdAt.toISOString()}>
                    {formatDate(blog.createdAt)}
                  </time>
                </div>
                <Separator orientation="vertical" className="h-4" />
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{readTime} min read</span>
                </div>
              </div>

              {/* Banner Image */}
              {blog.bannerImage && (
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border shadow-2xl">
                  <img
                    src={blog.bannerImage}
                    alt={blog.title}
                    className="object-cover w-full h-full"
                  />
                </div>
              )}
            </header>

            <Separator className="my-8" />

            {/* Article Content */}
            <div className="prose prose-slate dark:prose-invert max-w-none prose-headings:scroll-mt-20 prose-p:leading-7 prose-p:text-muted-foreground prose-headings:font-bold prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-img:rounded-xl prose-img:shadow-lg">
              {(() => {
                // Split content by Knowledge Check details blocks to handle them specifically
                const parts = blog.content.split(/(<details[\s\S]*?<\/details>)/g);
                return parts.map((part, index) => {
                  // Convert ALL <details> tags into the KnowledgeCheck UI for consistency and style
                  if (part.trim().startsWith("<details")) {

                    // -- Strategy 1: Attempt HTML Extraction (for structured AI output) --
                    // Extract question - look for font-semibold class or just first <p> tag
                    const questionMatch = part.match(/<p[^>]*class="[^"]*font-semibold[^"]*"[^>]*>(.*?)<\/p>/s) ||
                      part.match(/<p[^>]*>(.*?)<\/p>/s);

                    // Extract answer - look for the green text with checkmark
                    const answerMatch = part.match(/✅\s*Correct Answer:\s*(.*?)(?:<\/p>|$)/s) ||
                      part.match(/Correct Answer:\s*(.*?)(?:<\/p>|$)/s);

                    // Extract options from ul/li tags
                    const optionsMatch = part.match(/<ul[\s\S]*?<\/ul>/);

                    if (questionMatch && answerMatch) {
                      const question = questionMatch[1].replace(/<[^>]+>/g, "").trim();
                      const fullAnswerText = answerMatch[1].replace(/<[^>]+>/g, "").trim();

                      // Split answer and explanation by dash or just use full text
                      const dashIndex = fullAnswerText.indexOf(" - ");
                      const answer = dashIndex > 0 ? fullAnswerText.substring(0, dashIndex).trim() : fullAnswerText;
                      const explanation = dashIndex > 0 ? fullAnswerText.substring(dashIndex + 3).trim() : "";

                      const options: string[] = [];
                      if (optionsMatch) {
                        const optionRegex = /<li[^>]*>(.*?)<\/li>/gs;
                        let m;
                        while ((m = optionRegex.exec(optionsMatch[0])) !== null) {
                          const cleanOption = m[1].replace(/<[^>]+>/g, "").trim();
                          if (cleanOption) options.push(cleanOption);
                        }
                      }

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

                          // Inline code (no language specified)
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

                          // Code block with syntax highlighting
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
                        p: ({ node, ...props }: any) => {
                          // Extract text content from children (could be array or string)
                          let content = "";
                          if (typeof props.children === "string") {
                            content = props.children;
                          } else if (Array.isArray(props.children)) {
                            content = props.children.map((child: any) => 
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
                            
                            // Try to find where code ends
                            let code = remainingContent;
                            let textAfter = "";
                            
                            const endPatterns = [
                              /^(.*?[;}]\s*\}?\s*),\s+(\w+:)/,
                              /^(.*?[;}]\s*)\s*,\s+(\w+:)/,
                            ];
                            
                            for (const pattern of endPatterns) {
                              const match = remainingContent.match(pattern);
                              if (match) {
                                code = match[1].trim();
                                textAfter = remainingContent.substring(match[1].length).trim();
                                break;
                              }
                            }
                            
                            const isTextAfterCode = textAfter && /^(var|const|let|function|class|if|for|while|return|import|export)\s+/i.test(textAfter);
                            
                            return (
                              <>
                                {textBefore && <p>{textBefore}</p>}
                                <SyntaxHighlighter
                                  style={vscDarkPlus}
                                  language={language}
                                  PreTag="div"
                                  className="rounded-md border my-4 !bg-[#1e1e1e] text-sm leading-relaxed"
                                  showLineNumbers={true}
                                >
                                  {isTextAfterCode ? remainingContent : code}
                                </SyntaxHighlighter>
                                {textAfter && !isTextAfterCode && <p>{textAfter}</p>}
                              </>
                            );
                          }
                          
                          // COMPREHENSIVE CODE DETECTION - Handle AI mistakes
                          const codePatterns = [
                            /^(var|const|let)\s+\w+\s*[=;]/,
                            /^function\s+\w+\s*\(/,
                            /^\w+\s*=\s*function\s*\(/,
                            /^\w+\s*=\s*\([^)]*\)\s*=>/,
                            /^class\s+\w+/,
                            /^(if|while|for)\s*\(/,
                            /^\w+\.\w+\([^)]*\)/,
                            /.*;.*;\s*$/,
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
                          
                          // Check if content contains "mermaid" keyword
                          if (content.includes("mermaid") && (content.includes("flowchart") || content.includes("graph"))) {
                            const mermaidIndex = content.search(/mermaid\s*(?:flowchart|graph)/i);
                            
                            if (mermaidIndex !== -1) {
                              const textBefore = content.substring(0, mermaidIndex).trim();
                              const mermaidCode = content.substring(mermaidIndex).replace(/^mermaid\s*/i, "").trim();
                              
                              return (
                                <>
                                  {textBefore && <p>{textBefore}</p>}
                                  <Mermaid chart={mermaidCode} />
                                </>
                              );
                            }
                          }
                          
                          if (content.trim().startsWith("mermaid") || content.trim().startsWith("mermaidflowchart")) {
                            const mermaidCode = content.replace(/^mermaid\s*/i, "").trim();
                            if (mermaidCode) {
                              return <Mermaid chart={mermaidCode} />;
                            }
                          }
                          
                          return <p {...props} />;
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
            </div>
            {/* End Article Content */}

            {/* Article Footer */}
            <footer className="mt-12 pt-8 border-t">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {blog.certification && (
                    <Link href={`/blogs/${blog.certification.slug}`}>
                      <Button variant="outline" className="gap-2">
                        <ArrowLeft className="w-4 h-4" />
                        More in {blog.certification.name}
                      </Button>
                    </Link>
                  )}
                  <Link href="/blogs">
                    <Button variant="ghost">
                      All Blogs
                    </Button>
                  </Link>
                </div>
                
                <div className="text-sm text-muted-foreground">
                  Last updated: {formatDate(blog.updatedAt)}
                </div>
              </div>
            </footer>
          </article>
        </div>
      </div>
    </>
  );
}
