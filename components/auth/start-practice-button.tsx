"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { signIn } from "next-auth/react";
import { ArrowRight } from "lucide-react";

interface StartPracticeButtonProps {
  href?: string;
  certSlug?: string;
  topicSlug?: string;
  mode?: string;
  children: React.ReactNode;
  variant?: "default" | "outline" | "ghost" | "link" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  onClick?: () => void;
}

export function StartPracticeButton({
  href,
  certSlug,
  topicSlug,
  mode = "basic",
  children,
  variant = "default",
  size = "default",
  className,
  onClick,
}: StartPracticeButtonProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  const getTargetUrl = () => {
    if (href) return href;
    if (certSlug && topicSlug) {
      return `/${certSlug}/${topicSlug}/practice/${mode}`;
    }
    if (certSlug) {
      return `/${certSlug}/topics`;
    }
    return "/certifications";
  };

  const handleClick = () => {
    if (status === "loading") return;

    // Call custom onClick if provided
    if (onClick) {
      onClick();
    }

    if (!session) {
      // Not logged in - redirect to login with callback
      const targetUrl = getTargetUrl();
      signIn(undefined, { callbackUrl: targetUrl });
    } else {
      // Logged in - navigate to practice
      const targetUrl = getTargetUrl();
      router.push(targetUrl);
    }
  };

  return (
    <Button
      onClick={handleClick}
      variant={variant}
      size={size}
      className={className}
      disabled={status === "loading"}
    >
      {children}
      <ArrowRight className="ml-2 h-4 w-4" />
    </Button>
  );
}

