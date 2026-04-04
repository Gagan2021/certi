import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Leaderboard - Coming Soon",
  description: "Leaderboards are coming soon to CertiPrep",
};

export default function LeaderboardPage() {
  redirect("/upcoming");
}
