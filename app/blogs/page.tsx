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

  const [categories, certifications] = await Promise.all([
    prisma.blogCategory.findMany({
      where: {
        blogs: { some: {} },
      },
      orderBy: { name: 'asc' }
    }),
    prisma.certification.findMany({
      where: { blogs: { some: {} } },
      include: { _count: { select: { blogs: true } } },
      orderBy: { name: 'asc' }
    })
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="space-y-12">

          {/* =========================================================
              SCENARIO 1: LOGGED IN USER (Focus on Learning/Courses)
             ========================================================= */}
          {session ? (
            <>
              {/* Primary Content: Courses */}
              {certifications.length > 0 && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-3xl font-bold mb-2 flex items-center gap-2">
                      <GraduationCap className="h-8 w-8 text-primary" />
                      Interactive Courses
                    </h2>
                    <p className="text-muted-foreground">
                      Welcome back, {session.user?.name || "Learner"}! Continue your certification journey.
                    </p>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {certifications.map((cert) => (
                      <Link key={cert.id} href={`/learn/${cert.slug}`}>
                        <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer border-primary/20 bg-muted/5">
                          <CardHeader>
                            <CardTitle>{cert.name}</CardTitle>
                            <CardDescription>
                              {cert._count.blogs} interactive lessons available
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Secondary Content: Blogs (Pushed down) */}
              {categories.length > 0 && (
                <div className="pt-8 border-t">
                  <div className="mb-6">
                    <h2 className="text-2xl font-bold mb-2 flex items-center gap-2 text-muted-foreground">
                      <BookOpen className="h-6 w-6" />
                      Latest Articles
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Supplementary reading and updates.
                    </p>
                  </div>
                  <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {categories.map((category) => (
                      <Link key={category.id} href={`/blogs/${category.slug}`}>
                        <Card className="h-full hover:bg-muted/50 transition-colors cursor-pointer border-dashed">
                          <CardHeader className="p-4">
                            <CardTitle className="text-lg">{category.name}</CardTitle>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* =========================================================
                  SCENARIO 2: GUEST USER (Focus on SEO/Blogs/Discovery)
                 ========================================================= */}

              {/* Primary Content: Blog Categories */}
              {categories.length > 0 && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-3xl font-bold mb-2 flex items-center gap-2">
                      <BookOpen className="h-8 w-8 text-primary" />
                      Explore Articles
                    </h2>
                    <p className="text-muted-foreground">
                      Read our latest guides, tips, and insights on IT certifications.
                    </p>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categories.map((category) => (
                      <Link key={category.id} href={`/blogs/${category.slug}`}>
                        <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                          <CardHeader>
                            <LayoutGrid className="h-6 w-6 text-muted-foreground mb-2" />
                            <CardTitle>{category.name}</CardTitle>
                            <CardDescription>
                              Access free articles on {category.name}
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Secondary Content: Courses Teaser (Locked/CTA) */}
              {certifications.length > 0 && (
                <div className="pt-12">
                  <div className="rounded-2xl bg-gradient-to-br from-primary/5 to-secondary/5 border p-8 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="p-3 bg-background rounded-full shadow-sm">
                        <GraduationCap className="h-8 w-8 text-primary" />
                      </div>
                    </div>
                    <h2 className="text-2xl font-bold mb-3">Looking for Structured Courses?</h2>
                    <p className="text-muted-foreground max-w-lg mx-auto mb-6">
                      We check {certifications.length} full certification courses available for registered members.
                      Sign in to access quizzes, progress tracking, and interactive lessons.
                    </p>
                    <Link href="/auth/signin">
                      <button className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 rounded-lg font-medium transition-colors">
                        Sign In to Access Courses
                      </button>
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}

          {categories.length === 0 && certifications.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed rounded-xl bg-muted/30">
              <BookOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Content Available</h3>
              <p className="text-muted-foreground max-w-md">
                We are currently updating our learning resources. Check back soon.
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

