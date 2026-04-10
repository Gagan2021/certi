import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, Edit, Eye, Calendar, GraduationCap } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { DeleteBlogButton } from "@/components/admin/delete-blog-button";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{
    certificationId: string;
  }>;
}

async function getCertificationWithBlogs(certificationId: string) {
  return await prisma.certification.findUnique({
    where: {
      id: certificationId
    },
    include: {
      blogs: {
        orderBy: {
          updatedAt: "desc",
        },
      },
    },
  });
}

export default async function CertificationBlogsPage({ params }: PageProps) {
  const { certificationId } = await params;
  const certification = await getCertificationWithBlogs(certificationId);

  if (!certification) {
    notFound();
  }

  const blogs = certification.blogs || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/blogs">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <GraduationCap className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{certification.name}</h1>
              <p className="text-muted-foreground mt-1">
                {blogs.length} blog post{blogs.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>
        <Link href="/admin/blogs/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Blog Post
          </Button>
        </Link>
      </div>

      <Suspense fallback={<div>Loading blogs...</div>}>
        <div className="grid gap-4">
          {blogs.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground mb-4">
                  No blog posts yet for {certification.name}
                </p>
                <Link href="/admin/blogs/new">
                  <Button>Create First Blog Post</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            blogs.map((blog) => (
              <Card key={blog.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-xl">{blog.title}</CardTitle>
                        <Badge variant={blog.status === "published" ? "default" : "outline"}>
                          {blog.status}
                        </Badge>
                      </div>
                      {blog.description && (
                        <CardDescription className="line-clamp-2">
                          {blog.description}
                        </CardDescription>
                      )}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>Updated {formatDate(blog.updatedAt)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link href={`/blogs/${certification.slug}/${blog.slug}`} target="_blank">
                        <Button variant="ghost" size="icon" title="View">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Link href={`/admin/blogs/${blog.id}/edit`}>
                        <Button variant="ghost" size="icon" title="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <DeleteBlogButton blogId={blog.id} blogTitle={blog.title} />
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))
          )}
        </div>
      </Suspense>
    </div>
  );
}
