import { Metadata } from "next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Navbar } from "@/components/navbar";
import { Trophy, Medal, Award } from "lucide-react";
import { getLeaderboard } from "@/lib/leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard - Compete with Other Learners",
  description: "View daily, weekly, and monthly leaderboards. Compete for the top spot!",
};

export default async function LeaderboardPage() {
  const daily = await getLeaderboard("daily", 50);
  const weekly = await getLeaderboard("weekly", 50);
  const monthly = await getLeaderboard("monthly", 50);

  const LeaderboardList = ({ entries }: { entries: typeof daily }) => (
    <div className="space-y-2">
      {entries.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">No entries yet</p>
      ) : (
        entries.map((entry, index) => {
          const icon =
            entry.rank === 1 ? (
              <Trophy className="h-5 w-5 text-yellow-500" />
            ) : entry.rank === 2 ? (
              <Medal className="h-5 w-5 text-gray-400" />
            ) : entry.rank === 3 ? (
              <Award className="h-5 w-5 text-orange-500" />
            ) : null;

          return (
            <Card key={entry.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted">
                      {icon || <span className="font-semibold">#{entry.rank}</span>}
                    </div>
                    <div>
                      <div className="font-semibold">{entry.user.name || entry.user.email}</div>
                      <div className="text-sm text-muted-foreground">
                        {entry.xp} XP • {entry.streak} day streak • {Math.round(entry.accuracy * 100)}% accuracy
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">{Math.round(entry.score)}</div>
                    <div className="text-xs text-muted-foreground">Score</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12">
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4">Leaderboard</h1>
            <p className="text-muted-foreground">
              Compete with other learners and climb to the top!
            </p>
          </div>

          <Tabs defaultValue="daily" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="daily">Daily</TabsTrigger>
              <TabsTrigger value="weekly">Weekly</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
            </TabsList>
            <TabsContent value="daily">
              <Card>
                <CardHeader>
                  <CardTitle>Daily Leaderboard</CardTitle>
                </CardHeader>
                <CardContent>
                  <LeaderboardList entries={daily} />
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="weekly">
              <Card>
                <CardHeader>
                  <CardTitle>Weekly Leaderboard</CardTitle>
                </CardHeader>
                <CardContent>
                  <LeaderboardList entries={weekly} />
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="monthly">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Leaderboard</CardTitle>
                </CardHeader>
                <CardContent>
                  <LeaderboardList entries={monthly} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

