import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { getBlogDetail } from "@/lib/blog-actions";
import { notFound } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";

export async function generateMetadata({ params }: { params: { blogSlug: string } }) {
  const blog = await getBlogDetail(params.blogSlug);
  if (!blog) {
    return { title: "Blog Not Found" };
  }
  return {
    title: `${blog.title} - Certification Practice Platform`,
    description: blog.description || blog.title,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: { categorySlug: string; blogSlug: string };
}) {
  const blog = await getBlogDetail(params.blogSlug);

  if (!blog || blog.category.slug !== params.categorySlug) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* Breadcrumb */}
          <nav className="text-sm text-muted-foreground">
            <Link href="/blogs" className="hover:text-foreground">
              Blogs
            </Link>
            {" / "}
            <Link href={`/blogs/${blog.category.slug}`} className="hover:text-foreground">
              {blog.category.name}
            </Link>
            {" / "}
            <span className="text-foreground">{blog.title}</span>
          </nav>

          {/* Blog Header */}
          <div className="space-y-4">
            <div>
              <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-primary/10 text-primary mb-4">
                {blog.category.name}
              </span>
              <h1 className="text-4xl font-bold mb-4">{blog.title}</h1>
              <p className="text-muted-foreground text-lg">{blog.description}</p>
              <p className="text-sm text-muted-foreground mt-4">
                {new Date(blog.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>

            {blog.bannerImage && (
              <div className="aspect-video w-full overflow-hidden rounded-lg">
                <img
                  src={blog.bannerImage}
                  alt={blog.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Blog Content */}
          <Card>
            <CardContent className="py-8">
              <div className="prose prose-slate dark:prose-invert max-w-none">
                <ReactMarkdown>{blog.content}</ReactMarkdown>
              </div>
            </CardContent>
          </Card>

          {/* Back Button */}
          <div className="pt-6">
            <Link href={`/blogs/${blog.category.slug}`}>
              <Button variant="outline">← Back to {blog.category.name} Blogs</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

