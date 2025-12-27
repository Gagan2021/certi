"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trash2, Clock, HelpCircle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import Link from "next/link";

interface Certification {
    id: string;
    name: string;
    _count?: {
        mockTests: number;
    };
}

interface MockTest {
    id: string;
    name: string;
    description?: string;
    totalQuestions: number;
    timeLimit?: number;
    difficulty: string;
    createdAt: string;
}

export default function MockTestListPage() {
    const { toast } = useToast();
    const [certifications, setCertifications] = useState<Certification[]>([]);
    const [selectedCert, setSelectedCert] = useState<string | null>(null);
    const [mockTests, setMockTests] = useState<MockTest[]>([]);
    const [loadingCerts, setLoadingCerts] = useState(true);
    const [loadingMocks, setLoadingMocks] = useState(false);

    // Fetch certifications
    useEffect(() => {
        const fetchCertifications = async () => {
            try {
                const res = await fetch("/api/certifications");
                const data = await res.json();
                setCertifications(data.certifications || data || []);
            } catch (error) {
                toast({
                    title: "Error",
                    description: "Failed to fetch certifications",
                    variant: "destructive",
                });
            } finally {
                setLoadingCerts(false);
            }
        };

        fetchCertifications();
    }, [toast]);

    // Fetch mock tests when certification selected
    useEffect(() => {
        if (!selectedCert) {
            setMockTests([]);
            return;
        }

        const fetchMockTests = async () => {
            setLoadingMocks(true);
            try {
                const res = await fetch(`/api/mock-tests?certificationId=${selectedCert}`);
                const data = await res.json();
                setMockTests(Array.isArray(data) ? data : data.mockTests || []);
            } catch (error) {
                toast({
                    title: "Error",
                    description: "Failed to fetch mock tests",
                    variant: "destructive",
                });
            } finally {
                setLoadingMocks(false);
            }
        };

        fetchMockTests();
    }, [selectedCert, toast]);

    const handleDeleteMockTest = async (id: string) => {
        if (!confirm("Are you sure you want to delete this mock test? This action cannot be undone.")) return;

        try {
            const res = await fetch(`/api/mock-tests/${id}`, {
                method: "DELETE",
            });

            if (!res.ok) throw new Error("Failed to delete");

            setMockTests(mockTests.filter((t) => t.id !== id));
            toast({ title: "Success", description: "Mock test deleted successfully" });

            // Update local cert count
            setCertifications(prev => prev.map(c =>
                c.id === selectedCert
                    ? { ...c, _count: { mockTests: Math.max(0, (c._count?.mockTests || 0) - 1) } }
                    : c
            ));

        } catch (error) {
            toast({ title: "Error", description: "Failed to delete mock test", variant: "destructive" });
        }
    };

    return (
        <div className="flex flex-col h-full space-y-8">
            <div className="flex-none flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">All Mock Tests</h1>
                    <p className="text-muted-foreground">Overview of all generated mock tests by certification</p>
                </div>
                <Button asChild>
                    <Link href="/admin/mock-tests">Go to Generator</Link>
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar space-y-8">

                {loadingCerts ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {certifications.filter(c => (c._count?.mockTests || 0) > 0).map(cert => (
                            <Card
                                key={cert.id}
                                className={`cursor-pointer transition-all hover:shadow-md ${selectedCert === cert.id ? 'ring-2 ring-primary border-transparent' : 'hover:border-primary/50'}`}
                                onClick={() => setSelectedCert(cert.id)}
                            >
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-lg flex justify-between items-center">
                                        {cert.name}
                                    </CardTitle>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                                        <Badge variant="secondary">{cert._count?.mockTests} Tests</Badge>
                                    </div>
                                </CardHeader>
                            </Card>
                        ))}
                        {certifications.every(c => (c._count?.mockTests || 0) === 0) && (
                            <div className="col-span-full text-center py-10 bg-muted/20 border border-dashed rounded-xl">
                                <p className="text-muted-foreground mb-4">No mock tests found across any certification.</p>
                                <Button variant="outline" asChild><Link href="/admin/mock-tests">Generate First Mock</Link></Button>
                            </div>
                        )}
                    </div>
                )}

                {/* Selected Certification Mocks List */}
                {selectedCert && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="flex items-center gap-2 pb-2 border-b">
                            <h2 className="text-xl font-semibold">
                                {certifications.find(c => c.id === selectedCert)?.name} Tests
                            </h2>
                        </div>

                        {loadingMocks ? (
                            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
                        ) : mockTests.length === 0 ? (
                            <p className="text-muted-foreground py-4">No tests found (Count might be out of sync or they were deleted).</p>
                        ) : (
                            <div className="grid gap-4">
                                {mockTests.map(test => (
                                    <Card key={test.id} className="group overflow-hidden">
                                        <CardContent className="p-0 flex items-stretch">
                                            <div className={`w-2 ${test.difficulty === 'expert' ? 'bg-red-600' : test.difficulty === 'hard' ? 'bg-orange-500' : test.difficulty === 'medium' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                                            <div className="p-5 flex-1 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                <div>
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <h3 className="font-semibold text-lg">{test.name}</h3>
                                                        <Badge variant="outline" className="capitalize text-xs">{test.difficulty}</Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground line-clamp-1">{test.description}</p>
                                                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                                        <span className="flex items-center gap-1"><HelpCircle className="w-3 h-3" /> {test.totalQuestions} Qs</span>
                                                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {test.timeLimit}m</span>
                                                        <span>Created: {new Date(test.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {/* Future: Add View/Edit functionality */}
                                                    {/* <Button size="sm" variant="secondary"><Eye className="w-4 h-4 mr-1" /> View</Button> */}
                                                    <Button size="sm" variant="destructive" onClick={(e) => { e.stopPropagation(); handleDeleteMockTest(test.id); }}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                )}

            </div>
        </div>
    );
}
