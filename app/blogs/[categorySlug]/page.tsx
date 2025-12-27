import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getBlogsByCategorySlug, generateBlogsWithAI } from "@/lib/blog-actions";
import { BlogCategoryClient } from "@/components/blogs/blog-category-client";
import { BookOpen, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";

export async function generateMetadata({ params }: { params: { categorySlug: string } }) {
  const category = await getBlogsByCategorySlug(params.categorySlug);
  if (!category) {
    return { title: "Category Not Found" };
  }
  return {
    title: `${category.name} Blogs - Certification Practice Platform`,
    description: `Explore ${category.name} related blog posts and articles.`,
  };
}

export default async function BlogCategoryPage({ params }: { params: { categorySlug: string } }) {
  const category = await getBlogsByCategorySlug(params.categorySlug);

  if (!category) {
    notFound();
  }

  const blogs = category.blogs || [];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="space-y-8">
          <div>
            <Link href="/blogs" className="text-muted-foreground hover:text-foreground mb-4 inline-block">
              ← Back to Blogs
            </Link>
            <h1 className="text-4xl font-bold mb-4">{category.name} Blogs</h1>
            <p className="text-muted-foreground">
              {blogs.length > 0
                ? `${blogs.length} article${blogs.length !== 1 ? "s" : ""} available`
                : "No articles yet. Generate blogs with AI to get started."}
            </p>
          </div>

          {blogs.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Sparkles className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Blogs Yet</h3>
                <p className="text-muted-foreground mb-6">
                  This category doesn't have any blog posts yet. Generate blogs with AI to get started!
                </p>
                <BlogCategoryClient categoryId={category.id} />
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {blogs.map((blog) => (
                  <Link key={blog.id} href={`/blogs/${category.slug}/${blog.slug}`}>
                    <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                      {blog.bannerImage && (
                        <div className="aspect-video w-full overflow-hidden rounded-t-lg">
                          <img
                            src={blog.bannerImage}
                            alt={blog.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <CardHeader>
                        <CardTitle className="line-clamp-2">{blog.title}</CardTitle>
                        <CardDescription className="line-clamp-3">
                          {blog.description || "No description available"}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">
                            {new Date(blog.createdAt).toLocaleDateString()}
                          </span>
                          <Button variant="ghost" size="sm">
                            Read →
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

