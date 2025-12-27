import { Navbar } from "@/components/navbar";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { BrainCircuit, BookOpen, ChevronRight, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Mock Tests | CertPlatform",
  description: "Select a certification to view available mock tests.",
};

export default async function MockTestsIndexPage() {
  const certifications = await prisma.certification.findMany({
    where: {
      isPublic: true,
      questions: { some: {} } // Only certs with questions
    },
    include: {
      _count: {
        select: {
          questions: true,
          mockTests: true
        }
      }
    },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="container py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-extrabold tracking-tight mb-4 flex items-center justify-center gap-3">
            <BrainCircuit className="h-10 w-10 text-primary" />
            Certification Mock Tests
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Select a certification to browse available practice exams and simulations.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {certifications.map(cert => (
            <Link key={cert.id} href={`/mock-tests/${cert.slug}`} className="group h-full">
              <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10 hover:border-primary/50 group-hover:-translate-y-1">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between mb-2">
                    <div className="p-3 bg-primary/10 rounded-xl group-hover:bg-primary/20 transition-colors">
                      <GraduationCap className="h-8 w-8 text-primary" />
                    </div>
                    <Badge variant="outline" className="text-xs font-normal">
                      {cert.provider || "Standard"}
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-bold group-hover:text-primary transition-colors">
                    {cert.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm line-clamp-2 mb-6">
                    {cert.description || "Master this certification with our comprehensive question bank."}
                  </p>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm text-foreground/80 bg-muted/30 p-2 rounded">
                      <span className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-secondary-foreground" />
                        Pool Size
                      </span>
                      <span className="font-semibold">{cert._count.questions} Questions</span>
                    </div>
                    {/* Future: Show number of defined mock tests if we create them */}
                    {/* 
                                <div className="flex items-center justify-between text-sm text-foreground/80 bg-muted/30 p-2 rounded">
                                    <span className="flex items-center gap-2">
                                        <FileCheck className="h-4 w-4" />
                                        Exam Sets
                                    </span>
                                    <span className="font-semibold">{cert._count.mockTests} Available</span>
                                </div>
                                */}
                  </div>

                  <Button className="w-full mt-6 group-hover:bg-primary group-hover:text-primary-foreground" variant="secondary">
                    View Tests <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </CardContent>
              </Card>
            </Link>
          ))}

          {certifications.length === 0 && (
            <div className="col-span-full text-center py-20 bg-muted/20 rounded-xl border border-dashed">
              <p className="text-muted-foreground">No certifications available with active question banks at the moment.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
