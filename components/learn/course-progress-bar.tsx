"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface CourseProgressBarProps {
  totalItems: number;
  completedItems: number;
  certificationName: string;
}

export function CourseProgressBar({ totalItems, completedItems, certificationName }: CourseProgressBarProps) {
  const percentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  return (
    <div className="bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 border border-primary/20 rounded-xl p-6 mb-6 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-full transition-colors",
            percentage === 100 ? "bg-green-500/20 text-green-600" : "bg-primary/20 text-primary"
          )}>
            {percentage === 100 ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Circle className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Course Progress</h3>
            <p className="text-sm text-muted-foreground">{certificationName}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-primary">{percentage}%</div>
          <div className="text-xs text-muted-foreground">
            {completedItems} of {totalItems} completed
          </div>
        </div>
      </div>
      <Progress value={percentage} className="h-3" />
      {percentage === 100 && (
        <div className="mt-3 text-sm text-green-600 dark:text-green-400 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          Congratulations! You've completed this course! 🎉
        </div>
      )}
    </div>
  );
}
