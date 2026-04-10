import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBlogCategories, initializeBlogCategories } from "@/lib/blog-actions";
import { prisma } from "@/lib/prisma";
import { BookOpen, GraduationCap, LayoutGrid, Lock } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const metadata = {
  title: "Blogs & Learning - Certification Hub",
  description: "Explore our blog posts and comprehensive learning courses.",
};

export default async function BlogsPage() {
  const session = await getServerSession(authOptions);

  // Fetch certifications that have blogs
  const certifications = await prisma.certification.findMany({
    where: {
      blogs: {
        some: {
          status: "published"
        }
      }
    },
    include: {
      _count: {
        select: {
          blogs: {
            where: {
              status: "published"
            }
          }
        }
      }
    },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-muted/10">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="space-y-8">
          {/* Page Header */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
              <BookOpen className="inline-block h-10 w-10 mr-3 text-primary" />
              Explore Articles
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Read our latest guides, tips, and insights on IT certifications. Browse by certification to find relevant content.
            </p>
          </div>

          {/* Certification-based Blog Categories */}
          {certifications.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {certifications.map((cert) => (
                <Link key={cert.id} href={`/blogs/${cert.slug}`}>
                  <Card className="h-full hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 group">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="p-3 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                          <GraduationCap className="h-6 w-6 text-primary" />
                        </div>
                        <div className="text-sm font-semibold text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                          {cert._count.blogs} {cert._count.blogs === 1 ? 'article' : 'articles'}
                        </div>
                      </div>
                      <CardTitle className="text-xl group-hover:text-primary transition-colors">
                        {cert.name}
                      </CardTitle>
                      <CardDescription className="line-clamp-2">
                        Explore articles and guides related to {cert.name} certification
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center text-sm text-primary font-medium group-hover:gap-2 transition-all">
                        Browse Articles
                        <span className="ml-1 group-hover:ml-2 transition-all">→</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed rounded-xl bg-muted/30">
              <BookOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Articles Available Yet</h3>
              <p className="text-muted-foreground max-w-md">
                We are currently creating content. Check back soon for certification guides and articles.
              </p>
            </div>
          )}

          {/* CTA Section for Interactive Courses */}
          {session ? (
            <div className="mt-12 rounded-2xl bg-gradient-to-br from-primary/10 to-secondary/10 border-2 border-primary/20 p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-background rounded-full shadow-md">
                  <GraduationCap className="h-8 w-8 text-primary" />
                </div>
              </div>
              <h2 className="text-2xl font-bold mb-3">Ready for Interactive Learning?</h2>
              <p className="text-muted-foreground max-w-lg mx-auto mb-6">
                Access structured courses with quizzes, progress tracking, and hands-on practice for your certification journey.
              </p>
              <Link href="/learn">
                <button className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-lg font-medium transition-colors shadow-lg hover:shadow-xl">
                  Explore Interactive Courses
                </button>
              </Link>
            </div>
          ) : (
            <div className="mt-12 rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-background rounded-full shadow-sm">
                  <Lock className="h-8 w-8 text-primary" />
                </div>
              </div>
              <h2 className="text-2xl font-bold mb-3">Want More Than Just Articles?</h2>
              <p className="text-muted-foreground max-w-lg mx-auto mb-6">
                Sign in to access interactive courses, practice quizzes, mock tests, and track your certification progress.
              </p>
              <Link href="/auth/signin">
                <button className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-lg font-medium transition-colors">
                  Sign In to Get Started
                </button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

