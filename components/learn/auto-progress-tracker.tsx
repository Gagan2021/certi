"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";

interface AutoProgressTrackerProps {
    certificationId: string;
    topicId: string;
    conceptId?: string;
    blogId?: string;
}

export function AutoProgressTracker({
    certificationId,
    topicId,
    conceptId,
    blogId,
}: AutoProgressTrackerProps) {
    const { data: session } = useSession();
    const hasTracked = useRef(false);

    useEffect(() => {
        // Only track once per page load and only if user is logged in
        if (!session?.user || hasTracked.current) return;

        const trackProgress = async () => {
            try {
                // Wait a bit to ensure user is actually reading (not just passing through)
                await new Promise(resolve => setTimeout(resolve, 3000)); // 3 seconds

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

                if (response.ok) {
                    hasTracked.current = true;
                }
            } catch (error) {
                console.error("Error tracking progress:", error);
            }
        };

        trackProgress();
    }, [session, certificationId, topicId, conceptId, blogId]);

    // This component doesn't render anything
    return null;
}
