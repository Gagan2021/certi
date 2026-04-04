import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import Mermaid from "@/components/mermaid";
import { KnowledgeCheck } from "@/components/knowledge-check";
import { BlogMobileNav } from "@/components/blog-mobile-nav";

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
      category: true,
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
      category: true,
      // author: true, // Removed: Not in schema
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
    <div className="container py-12 flex-1 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb - Hidden on mobile to save space, shown in sticky bar logic */}
        <nav className="hidden md:block text-sm text-muted-foreground">
          <Link href="/blogs" className="hover:text-foreground">
            Blogs
          </Link>
          {blog.category && (
            <>
              {" / "}
              <Link href={`/blogs/${blog.category.slug}`} className="hover:text-foreground">
                {blog.category.name}
              </Link>
            </>
          )}
          {" / "}
          <span className="text-foreground">{blog.title}</span>
        </nav>

        {/* Header Section */}
        <div className="space-y-4">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl lg:text-5xl">
            {blog.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(blog.createdAt)}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-medium">•</span>
              <span>{readTime} min read</span>
            </div>
          </div>
        </div>

        {blog.bannerImage && (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
            <img
              src={blog.bannerImage}
              alt={blog.title}
              className="object-cover w-full h-full"
            />
          </div>
        )}

        {/* Content Card */}
        <Card>
          <CardContent className="py-8">
            <div className="prose prose-slate dark:prose-invert max-w-none">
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
          </CardContent>
        </Card>

        {/* Desktop Back Button */}
        <div className="hidden md:block pt-6">
          {blog.category && (
            <Link href={`/blogs/${blog.category.slug}`}>
              <Button variant="outline">← Back to {blog.category.name} Blogs</Button>
            </Link>
          )}
        </div>
      </div>

      {blog.category && (
        <BlogMobileNav categorySlug={blog.category.slug} />
      )}
    </div>
  );
}
