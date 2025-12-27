import { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/navbar";
import { Flame, Trophy } from "lucide-react";

export const metadata: Metadata = {
  title: "Daily Quiz - 10 Questions Daily Challenge",
  description: "Complete today's quiz to earn XP and maintain your streak",
};

export default function DailyQuizPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold">Daily Quiz</h1>
            <p className="text-muted-foreground">
              Complete 10 questions daily to earn XP and build your streak
            </p>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Today's Challenge</CardTitle>
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-orange-500" />
                  <span className="font-semibold">5 day streak</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold">10</div>
                  <div className="text-sm text-muted-foreground">Questions</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">100</div>
                  <div className="text-sm text-muted-foreground">XP Reward</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">Mixed</div>
                  <div className="text-sm text-muted-foreground">Difficulty</div>
                </div>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">Quiz Status</p>
                <p className="font-semibold">Not Started</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Start the quiz to begin earning XP and maintaining your streak!
                </p>
              </div>

              <Button className="w-full" size="lg">
                Start Daily Quiz
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Streak Rewards</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted rounded">
                  <div className="flex items-center gap-3">
                    <Trophy className="h-5 w-5 text-yellow-500" />
                    <span>7 days - 50 bonus XP</span>
                  </div>
                  <Badge variant="outline">Unlocked</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded">
                  <div className="flex items-center gap-3">
                    <Trophy className="h-5 w-5 text-gray-400" />
                    <span>14 days - 100 bonus XP</span>
                  </div>
                  <Badge variant="outline">2 days away</Badge>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded">
                  <div className="flex items-center gap-3">
                    <Trophy className="h-5 w-5 text-gray-400" />
                    <span>30 days - 500 bonus XP + Badge</span>
                  </div>
                  <Badge variant="outline">18 days away</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

