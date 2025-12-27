"use client";

import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { signIn } from "next-auth/react";

interface CertificationPageClientProps {
  certSlug: string;
}

export function CertificationPageClient({ certSlug }: CertificationPageClientProps) {
  const router = useRouter();
  const { data: session, status } = useSession();

  const handleStartPracticing = () => {
    if (status === "loading") return;

    if (!session) {
      signIn(undefined, { callbackUrl: `/${certSlug}/topics` });
      return;
    }

    // Scroll to topics section
    setTimeout(() => {
      const topicsSection = document.getElementById("topics-section");
      if (topicsSection) {
        topicsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  };

  return (
    <Button onClick={handleStartPracticing} disabled={status === "loading"}>
      Start Practicing
    </Button>
  );
}

