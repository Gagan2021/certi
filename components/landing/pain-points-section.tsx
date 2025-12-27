import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, Zap, Shield, Brain } from "lucide-react";

export function PainPointsSection() {
  return (
    <section className="container py-24 bg-muted/50">
      <div className="text-center space-y-4 mb-12">
        <h2 className="text-3xl md:text-4xl font-bold">
          Stop wasting time on useless MCQs. Practice only what{" "}
          <span className="text-primary">YOU</span> need.
        </h2>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <Target className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Weak Topic Detection</CardTitle>
            <CardDescription>
              AI identifies your weak areas and focuses practice on what matters most
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <Zap className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Adaptive Retest Engine</CardTitle>
            <CardDescription>
              Get personalized retests with 60% weak concepts, 25% related topics, 15% new questions
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <Shield className="h-10 w-10 text-primary mb-4" />
            <CardTitle>Real Exam Simulation</CardTitle>
            <CardDescription>
              Timed mock tests with exam-style UI and pass prediction algorithms
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <Brain className="h-10 w-10 text-primary mb-4" />
            <CardTitle>AI Training Mode</CardTitle>
            <CardDescription>
              Detailed explanations and concept-based learning paths
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </section>
  );
}

