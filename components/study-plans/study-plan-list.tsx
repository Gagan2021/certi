"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Target } from "lucide-react";

interface StudyPlan {
  id: string;
  examDate: Date;
  hoursPerDay: number;
  isActive: boolean;
  certification: {
    id: string;
    name: string;
  };
}

interface StudyPlanListProps {
  studyPlans: StudyPlan[];
}

export function StudyPlanList({ studyPlans }: StudyPlanListProps) {
  if (studyPlans.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No study plans yet. Create your first one above!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      {studyPlans.map((plan) => {
        const examDate = new Date(plan.examDate);
        const today = new Date();
        const daysRemaining = Math.ceil((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        return (
          <Card key={plan.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{plan.certification.name}</CardTitle>
                <Badge variant={plan.isActive ? "default" : "secondary"}>
                  {plan.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <CardDescription>
                Exam Date: {examDate.toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{plan.hoursPerDay} hours/day</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>
                  {daysRemaining > 0 ? `${daysRemaining} days remaining` : "Exam date passed"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Target className="h-4 w-4 text-muted-foreground" />
                <span>Study plan active</span>
              </div>
              <Button variant="outline" className="w-full">View Plan</Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

