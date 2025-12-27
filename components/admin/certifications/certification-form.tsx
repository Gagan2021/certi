"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createCertification, updateCertification } from "@/app/admin/certifications/actions";

interface CertificationFormProps {
  certification?: {
    id: string;
    name: string;
    description: string | null;
    provider: string | null;
    isFree: boolean;
    price: number | null;
    imageUrl: string | null;
    isPublic: boolean;
  };
}

export function CertificationForm({ certification }: CertificationFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);

    const result = certification
      ? await updateCertification(certification.id, formData)
      : await createCertification(formData);

    if (result.success) {
      router.push("/admin/certifications");
      router.refresh();
    } else {
      alert(result.error || "Failed to save certification");
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{certification ? "Edit" : "Create"} Certification</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              name="name"
              required
              defaultValue={certification?.name}
              placeholder="e.g., AWS Solutions Architect"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={certification?.description || ""}
              placeholder="Certification description..."
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <Input
              id="provider"
              name="provider"
              defaultValue={certification?.provider || ""}
              placeholder="e.g., AWS, Microsoft, Google"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isFree"
              name="isFree"
              defaultChecked={certification?.isFree || false}
              value="true"
            />
            <Label htmlFor="isFree" className="cursor-pointer">
              Free Certification
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="price">Price (USD)</Label>
            <Input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={certification?.price || ""}
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl">Image URL</Label>
            <Input
              id="imageUrl"
              name="imageUrl"
              type="url"
              defaultValue={certification?.imageUrl || ""}
              placeholder="https://example.com/image.jpg"
            />
            <p className="text-sm text-muted-foreground">
              Recommended size: <strong>800x600px</strong> (4:3 aspect ratio) or <strong>1200x600px</strong> (2:1 banner). 
              Max file size: <strong>500KB</strong>. Formats: JPG, PNG, WebP.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isPublic"
              name="isPublic"
              defaultChecked={certification?.isPublic !== false}
              value="true"
            />
            <Label htmlFor="isPublic" className="cursor-pointer">
              Public (visible to users)
            </Label>
          </div>

          <div className="flex gap-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : certification ? "Update" : "Create"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

