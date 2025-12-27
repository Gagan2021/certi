import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Study Plans - Coming Soon",
  description: "AI-Generated personalized study plans coming soon",
};

export default function StudyPlansPage() {
  redirect("/upcoming");
}

