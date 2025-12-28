import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBlogCategories, initializeBlogCategories } from "@/lib/blog-actions";
import { prisma } from "@/lib/prisma";
import { BookOpen, GraduationCap, LayoutGrid } from "lucide-react";

export const metadata = {
  title: "Blogs & Learning - Certification Hub",
  description: "Explore our blog posts and comprehensive learning courses.",
};

export default async function BlogsPage() {
  const [categories, certifications] = await Promise.all([
    prisma.blogCategory.findMany({
      where: {
        blogs: { some: {} },
        slug: { not: 'general' }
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

          {/* Courses Section */}
          {certifications.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-3xl font-bold mb-2 flex items-center gap-2">
                  <GraduationCap className="h-8 w-8 text-primary" />
                  Interactive Courses
                </h2>
                <p className="text-muted-foreground">
                  Deep-dive, structured curriculum generated for specific certifications.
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

          {/* Categories Section */}
          {categories.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-3xl font-bold mb-2 flex items-center gap-2">
                  <LayoutGrid className="h-8 w-8 text-primary" />
                  Blog Categories
                </h2>
                <p className="text-muted-foreground">
                  Browse articles by topic.
                </p>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categories.map((category) => (
                  <Link key={category.id} href={`/blogs/${category.slug}`}>
                    <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                      <CardHeader>
                        <BookOpen className="h-6 w-6 text-muted-foreground mb-2" />
                        <CardTitle>{category.name}</CardTitle>
                        <CardDescription>
                          Explore {category.name.toLowerCase()} articles
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {categories.length === 0 && certifications.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center border-2 border-dashed rounded-xl bg-muted/30">
              <BookOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Content Available</h3>
              <p className="text-muted-foreground max-w-md">
                We are currently updating our learning resources. Check back soon for new blogs and courses.
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

