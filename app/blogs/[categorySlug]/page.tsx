import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, ArrowLeft, Calendar, Clock, GraduationCap } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ categorySlug: string }> }) {
  const { categorySlug } = await params;
  const certification = await prisma.certification.findUnique({
    where: { slug: categorySlug },
  });
  
  if (!certification) {
    return { title: "Certification Not Found" };
  }
  
  return {
    title: `${certification.name} Articles & Guides - CertiPrep`,
    description: `Explore comprehensive articles, guides, and tips for ${certification.name} certification. Learn from expert insights and prepare effectively.`,
    openGraph: {
      title: `${certification.name} Articles & Guides`,
      description: `Comprehensive articles and guides for ${certification.name} certification`,
      type: "website",
    },
  };
}

export default async function CertificationBlogsPage({ params }: { params: Promise<{ categorySlug: string }> }) {
  const { categorySlug } = await params;
  
  const certification = await prisma.certification.findUnique({
    where: { slug: categorySlug },
    include: {
      blogs: {
        where: {
          status: "published"
        },
        orderBy: {
          createdAt: "desc"
        }
      }
    }
  });

  if (!certification) {
    notFound();
  }

  const blogs = certification.blogs || [];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/10">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="space-y-8">
          {/* Breadcrumb & Header */}
          <div className="space-y-4">
            <Link href="/blogs">
              <Button variant="ghost" size="sm" className="gap-2 hover:gap-3 transition-all">
                <ArrowLeft className="h-4 w-4" />
                Back to All Categories
              </Button>
            </Link>
            
            <div className="flex items-start gap-4">
              <div className="p-4 bg-primary/10 rounded-xl">
                <GraduationCap className="h-10 w-10 text-primary" />
              </div>
              <div className="flex-1">
                <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-3">
                  {certification.name}
                </h1>
                <p className="text-lg text-muted-foreground">
                  {blogs.length > 0
                    ? `${blogs.length} article${blogs.length !== 1 ? "s" : ""} to help you master this certification`
                    : "Articles coming soon for this certification"}
                </p>
              </div>
            </div>
          </div>

          {/* Blog Grid */}
          {blogs.length === 0 ? (
            <Card className="border-2 border-dashed">
              <CardContent className="py-16 text-center">
                <BookOpen className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Articles Yet</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  We're working on creating comprehensive content for {certification.name}. Check back soon!
                </p>
                <Link href="/blogs">
                  <Button variant="outline">
                    Explore Other Certifications
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {blogs.map((blog) => (
                <Link key={blog.id} href={`/blogs/${certification.slug}/${blog.slug}`}>
                  <Card className="h-full hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 group overflow-hidden">
                    {blog.bannerImage && (
                      <div className="aspect-video w-full overflow-hidden">
                        <img
                          src={blog.bannerImage}
                          alt={blog.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    )}
                    <CardHeader className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <time dateTime={blog.createdAt.toISOString()}>
                          {formatDate(blog.createdAt)}
                        </time>
                      </div>
                      <CardTitle className="text-xl line-clamp-2 group-hover:text-primary transition-colors">
                        {blog.title}
                      </CardTitle>
                      {blog.description && (
                        <CardDescription className="line-clamp-3">
                          {blog.description}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center text-sm text-primary font-medium group-hover:gap-2 transition-all">
                        Read Article
                        <span className="ml-1 group-hover:ml-2 transition-all">→</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}

          {/* CTA Section */}
          <div className="mt-12 rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 border-2 border-primary/20 p-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 bg-background rounded-full shadow-md">
                <GraduationCap className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h2 className="text-2xl font-bold mb-3">Ready to Practice?</h2>
            <p className="text-muted-foreground max-w-lg mx-auto mb-6">
              Take your learning further with interactive courses, practice quizzes, and mock tests for {certification.name}.
            </p>
            <Link href={`/learn/${certification.slug}`}>
              <Button size="lg" className="shadow-lg hover:shadow-xl">
                Start Interactive Course
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

