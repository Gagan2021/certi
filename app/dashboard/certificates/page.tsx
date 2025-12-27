import { Navbar } from "@/components/navbar";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { Award, Lock, Download, ExternalLink, BadgeCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function CertificatesPage() {
    const session = await requireAuth("/dashboard/certificates");

    // Fetch all certifications to check against
    const allCertifications = await prisma.certification.findMany({
        orderBy: { name: 'asc' }
    });

    // Fetch user's active certifications (In Progress)
    const userCertifications = await prisma.userCertification.findMany({
        where: { userId: session.user.id },
        select: { certificationId: true }
    });

    // Fetch successful attempts to determine completion (Score > 75%)
    const passedAttempts = await prisma.attempt.findMany({
        where: {
            userId: session.user.id,
            score: { gte: 75 },
            isCompleted: true,
            certificationId: { not: null }
        },
        select: { certificationId: true }
    });

    const startedCertIds = new Set(userCertifications.map(uc => uc.certificationId));
    const passedCertIds = new Set(passedAttempts.map(pa => pa.certificationId).filter(Boolean) as string[]);

    // Filter certifications that are either started OR passed
    // The user wants to see certificates for "started" (blurred) and "completed" (downloadable)
    // If user hasn't started, we might skip it or show in a separate "Available" section. 
    // For now, let's show all relevant ones.
    const relevantCerts = allCertifications.filter(cert => startedCertIds.has(cert.id) || passedCertIds.has(cert.id));

    return (
        <div className="min-h-screen bg-background">
            <Navbar />
            <div className="container py-12 max-w-6xl">
                <div className="mb-10 text-center">
                    <h1 className="text-4xl font-extrabold tracking-tight mb-4 flex items-center justify-center gap-3">
                        <Award className="h-10 w-10 text-yellow-500" />
                        My Certificates
                    </h1>
                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                        Track your professional achievements. Complete courses and pass assessments to unlock official certificates.
                    </p>
                </div>

                {relevantCerts.length === 0 ? (
                    <div className="text-center py-20 bg-muted/30 rounded-xl border border-dashed">
                        <Award className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                        <h2 className="text-2xl font-bold mb-2">No Certificates Earned Yet</h2>
                        <p className="text-muted-foreground mb-6">Start a certification course to begin your journey.</p>
                        <Button size="lg" asChild>
                            <Link href="/certifications">Browse Certifications</Link>
                        </Button>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 gap-8">
                        {relevantCerts.map(cert => {
                            const isCompleted = passedCertIds.has(cert.id);

                            return (
                                <Card key={cert.id} className={`overflow-hidden transition-all duration-300 ${isCompleted ? 'border-yellow-500/50 shadow-lg shadow-yellow-500/10' : 'border-muted opacity-90'}`}>
                                    <div className="relative h-64 bg-slate-900 border-b flex items-center justify-center overflow-hidden group">
                                        {/* Certificate Preview Background */}
                                        <div className={`absolute inset-0 bg-[url('/placeholder-certificate.png')] bg-cover bg-center ${isCompleted ? '' : 'blur-md brightness-50 grayscale'}`}></div>

                                        {/* Overlay Content */}
                                        <div className="relative z-10 text-center p-6 w-full h-full flex flex-col items-center justify-center">
                                            {isCompleted ? (
                                                <>
                                                    <div className="bg-yellow-500/20 p-4 rounded-full mb-4 ring-1 ring-yellow-500/50">
                                                        <BadgeCheck className="h-12 w-12 text-yellow-400" />
                                                    </div>
                                                    <h3 className="text-white font-serif text-2xl font-bold mb-1 tracking-wide">{cert.name}</h3>
                                                    <p className="text-slate-300 text-sm uppercase tracking-widest mb-6">Official Certified Developer</p>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="bg-background/20 backdrop-blur-sm p-4 rounded-full mb-4">
                                                        <Lock className="h-10 w-10 text-white/80" />
                                                    </div>
                                                    <h3 className="text-white/80 font-serif text-2xl font-bold mb-2 blur-[2px] select-none">{cert.name}</h3>
                                                    <div className="mt-4 bg-black/60 backdrop-blur-md text-white px-6 py-2 rounded-full text-sm font-medium border border-white/10">
                                                        Complete Course to Unlock
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <CardContent className="p-6">
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <h4 className="font-semibold text-lg">{cert.name}</h4>
                                                <p className="text-sm text-muted-foreground">{cert.provider || "CertPlatform"}</p>
                                            </div>
                                            {isCompleted ? (
                                                <Badge className="bg-green-600 hover:bg-green-700">Verified</Badge>
                                            ) : (
                                                <Badge variant="outline">In Progress</Badge>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            {!isCompleted && (
                                                <p className="text-sm text-muted-foreground italic">
                                                    "Keep going! You are building the skills that will define your future career."
                                                </p>
                                            )}
                                            {isCompleted && (
                                                <p className="text-sm text-muted-foreground">
                                                    Issued on: {new Date().toLocaleDateString()} {/* In production we'd use actual completion date */}
                                                </p>
                                            )}
                                        </div>
                                    </CardContent>

                                    <CardFooter className="bg-muted/30 p-4 flex gap-3">
                                        {isCompleted ? (
                                            <>
                                                <Button className="flex-1 gap-2" variant="default">
                                                    <Download className="h-4 w-4" /> Download PDF
                                                </Button>
                                                <Button className="flex-1 gap-2" variant="outline">
                                                    <ExternalLink className="h-4 w-4" /> Share
                                                </Button>
                                            </>
                                        ) : (
                                            <Button className="w-full gap-2" variant="secondary" asChild>
                                                <Link href={`/learn/${cert.slug}`}>
                                                    Resume Learning
                                                </Link>
                                            </Button>
                                        )}
                                    </CardFooter>
                                </Card>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
