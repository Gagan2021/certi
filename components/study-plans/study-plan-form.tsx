"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createStudyPlan } from "@/app/study-plans/actions";

interface StudyPlanFormProps {
  certifications: Array<{ id: string; name: string }>;
}

export function StudyPlanForm({ certifications }: StudyPlanFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const result = await createStudyPlan(formData);

    if (result.success) {
      router.refresh();
      if (form) {
        form.reset();
      }
    } else {
      alert(result.error || "Failed to create study plan");
    }
    setIsSubmitting(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Study Plan</CardTitle>
        <CardDescription>
          Enter your exam details to generate a customized study plan
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="certificationId">Certification *</Label>
              <Select name="certificationId" required>
                <SelectTrigger>
                  <SelectValue placeholder="Select certification" />
                </SelectTrigger>
                <SelectContent>
                  {certifications.map((cert) => (
                    <SelectItem key={cert.id} value={cert.id}>
                      {cert.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="examDate">Exam Date *</Label>
              <Input
                id="examDate"
                name="examDate"
                type="date"
                required
                min={new Date().toISOString().split("T")[0]}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="hoursPerDay">Hours per Day *</Label>
            <Input
              id="hoursPerDay"
              name="hoursPerDay"
              type="number"
              min="1"
              max="12"
              step="0.5"
              defaultValue="2"
              required
            />
          </div>
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Generating..." : "Generate Study Plan"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

