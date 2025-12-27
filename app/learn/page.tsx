import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { GraduationCap } from "lucide-react";

export const metadata = {
    title: "Learning Center - Certification Hub",
    description: "Free comprehensive courses for IT certifications.",
};

export default async function LearnPage() {
    const certifications = await prisma.certification.findMany({
        where: {
            blogs: {
                some: {} // Only show certs with blogs
            }
        },
        include: {
            _count: {
                select: { blogs: true }
            }
        },
        orderBy: { name: "asc" },
    });

    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <div className="container py-12 flex-1">
                <div className="space-y-8">
                    <div>
                        <h1 className="text-4xl font-bold mb-4">Learning Center</h1>
                        <p className="text-muted-foreground">
                            Deep-dive interactive courses generated for your certifications.
                        </p>
                    </div>

                    {certifications.length === 0 ? (
                        <div className="text-center py-12">
                            <p className="text-muted-foreground">No courses available yet. Check back soon!</p>
                        </div>
                    ) : (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {certifications.map((cert) => (
                                <Link key={cert.id} href={`/learn/${cert.slug}`}>
                                    <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                                        <CardHeader>
                                            <GraduationCap className="h-8 w-8 text-primary mb-2" />
                                            <CardTitle>{cert.name}</CardTitle>
                                            <CardDescription>
                                                {cert._count.blogs} lessons available
                                            </CardDescription>
                                        </CardHeader>
                                    </Card>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
