"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { generateBlogsWithAI } from "@/lib/blog-actions";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2 } from "lucide-react";

interface BlogCategoryClientProps {
  categoryId: string;
}

export function BlogCategoryClient({ categoryId }: BlogCategoryClientProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const router = useRouter();

  async function handleGenerate() {
    setIsGenerating(true);
    try {
      const result = await generateBlogsWithAI(categoryId, 5);
      if (result.success) {
        router.refresh();
      } else {
        alert(result.error || "Failed to generate blogs");
      }
    } catch (error) {
      console.error("Error generating blogs:", error);
      alert("Failed to generate blogs. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Button onClick={handleGenerate} disabled={isGenerating} size="lg">
      {isGenerating ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Generating...
        </>
      ) : (
        <>
          <Sparkles className="mr-2 h-4 w-4" />
          Generate Blogs with AI
        </>
      )}
    </Button>
  );
}

