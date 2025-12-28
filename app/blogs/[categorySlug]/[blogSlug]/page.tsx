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
  params: {
    categorySlug: string;
    blogSlug: string;
  };
}

export default async function BlogPage({ params }: BlogPageProps) {
  const blog = await prisma.blog.findUnique({
    where: {
      slug: params.blogSlug,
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

  return (
    <div className="container py-12 flex-1 pb-24">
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
                  // Custom rendering for Knowledge Check blocks embedded in details tags
                  if (part.trim().startsWith("<details") && part.includes("Knowledge Check")) {
                    const questionMatch = part.match(/<p class="font-semibold mb-2">(.*?)<\/p>/);
                    const answerMatch = part.match(/Correct Answer: (.*?)<\/p>/);
                    const optionsMatch = part.match(/<ul[\s\S]*?<\/ul>/);

                    if (questionMatch && answerMatch && optionsMatch) {
                      const question = questionMatch[1];
                      const FullAnswerText = answerMatch[1];
                      const answer = FullAnswerText.split("-")[0].trim();
                      const explanation = FullAnswerText.split("-").slice(1).join("-").trim();

                      const options = [];
                      const optionRegex = /<li>(.*?)<\/li>/g;
                      let m;
                      while ((m = optionRegex.exec(optionsMatch[0])) !== null) {
                        options.push(m[1]);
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
                          // If it's a mermaid block, let the pre tag handle it (via children) or handled later. 
                          // Actually, ReactMarkdown passes the code content as children to 'code', and 'code' is inside 'pre'.
                          // But we want to intercept the block.
                          if (className === "language-mermaid") return null;

                          // Inline code (no language specified)
                          if (!match) {
                            return (
                              <code className="bg-secondary px-1.5 py-0.5 rounded text-sm font-mono text-primary font-bold" {...props}>
                                {children}
                              </code>
                            );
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
                          // Check if it's a mermaid block
                          if (children && children.props && children.props.className === "language-mermaid") {
                            return <Mermaid chart={children.props.children} />;
                          }
                          // Just render children (which will be the SyntaxHighlighter from code component, OR raw text if something weird happens)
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
