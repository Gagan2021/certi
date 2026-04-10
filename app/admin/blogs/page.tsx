import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Eye, Calendar, Tag, GraduationCap, FileText } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { DeleteBlogButton } from "@/components/admin/delete-blog-button";

async function getCertificationsWithBlogs() {
  return await prisma.certification.findMany({
    include: {
      _count: {
        select: {
          blogs: true
        }
      }
    },
    orderBy: {
      name: "asc",
    },
  });
}

export default async function AdminBlogsPage() {
  const certifications = await getCertificationsWithBlogs();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Blog Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage blog posts by certification
          </p>
        </div>
        <Link href="/admin/blogs/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Blog Post
          </Button>
        </Link>
      </div>

      <Suspense fallback={<div>Loading certifications...</div>}>
        {certifications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <GraduationCap className="h-16 w-16 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No certifications available</p>
              <Link href="/admin/certifications">
                <Button>Create Certification First</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certifications.map((cert) => (
              <Link key={cert.id} href={`/admin/blogs/certification/${cert.id}`}>
                <Card className="h-full hover:shadow-xl transition-all duration-300 cursor-pointer border-2 hover:border-primary/50 group">
                  <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="p-3 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                        <GraduationCap className="h-6 w-6 text-primary" />
                      </div>
                      <div className="text-sm font-semibold text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                        {cert._count.blogs} {cert._count.blogs === 1 ? 'post' : 'posts'}
                      </div>
                    </div>
                    <CardTitle className="text-xl group-hover:text-primary transition-colors line-clamp-2">
                      {cert.name}
                    </CardTitle>
                    <CardDescription>
                      Manage blog posts for this certification
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center text-sm text-primary font-medium group-hover:gap-2 transition-all">
                      Manage Blogs
                      <span className="ml-1 group-hover:ml-2 transition-all">→</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </Suspense>
    </div>
  );
}
