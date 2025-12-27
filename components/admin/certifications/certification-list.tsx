"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { deleteCertification, toggleCertificationVisibility } from "@/app/admin/certifications/actions";

interface Certification {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isFree: boolean;
  price: number | null;
  imageUrl: string | null;
  isPublic: boolean;
  _count: {
    topics: number;
    questions: number;
  };
}

interface CertificationListProps {
  certifications: Certification[];
}

export function CertificationList({ certifications }: CertificationListProps) {
  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this certification?")) {
      await deleteCertification(id);
      window.location.reload();
    }
  };

  const handleToggleVisibility = async (id: string, currentVisibility: boolean) => {
    await toggleCertificationVisibility(id, !currentVisibility);
    window.location.reload();
  };

  if (certifications.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No certifications yet. Create your first one!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {certifications.map((cert) => (
        <Card key={cert.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle>{cert.name}</CardTitle>
                <CardDescription className="mt-2">
                  {cert.description || "No description"}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleToggleVisibility(cert.id, cert.isPublic)}
              >
                {cert.isPublic ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant={cert.isFree ? "default" : "secondary"}>
                {cert.isFree ? "Free" : `$${cert.price || 0}`}
              </Badge>
              <Badge variant={cert.isPublic ? "default" : "outline"}>
                {cert.isPublic ? "Public" : "Private"}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground">
              <p>{cert._count.topics} Topics</p>
              <p>{cert._count.questions} Questions</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/admin/certifications/${cert.id}/edit`}>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleDelete(cert.id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

