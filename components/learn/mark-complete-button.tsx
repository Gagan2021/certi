"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface MarkCompleteButtonProps {
    certificationId: string;
    topicId: string;
    conceptId?: string;
    blogId?: string;
    isCompleted?: boolean;
}

export function MarkCompleteButton({
    certificationId,
    topicId,
    conceptId,
    blogId,
    isCompleted = false,
}: MarkCompleteButtonProps) {
    const [loading, setLoading] = useState(false);
    const [completed, setCompleted] = useState(isCompleted);
    const router = useRouter();

    const handleMarkComplete = async () => {
        setLoading(true);
        try {
            const response = await fetch("/api/course-progress", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    certificationId,
                    topicId,
                    conceptId,
                    blogId,
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to mark as complete");
            }

            setCompleted(true);
            toast.success("Marked as complete! 🎉");
            router.refresh();
        } catch (error) {
            console.error("Error marking complete:", error);
            toast.error("Failed to mark as complete");
        } finally {
            setLoading(false);
        }
    };

    if (completed) {
        return (
            <Button variant="outline" disabled className="gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                Completed
            </Button>
        );
    }

    return (
        <Button
            onClick={handleMarkComplete}
            disabled={loading}
            className="gap-2"
            variant="default"
        >
            {loading ? (
                <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Marking...
                </>
            ) : (
                <>
                    <CheckCircle2 className="w-4 h-4" />
                    Mark as Complete
                </>
            )}
        </Button>
    );
}
