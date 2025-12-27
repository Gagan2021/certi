"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { BookOpen, Clock, Target, Zap } from "lucide-react";

interface DifficultySelectorProps {
  certification: { id: string; name: string; slug: string };
  topic: { id: string; name: string; slug: string };
  onStartPractice: (config: PracticeConfig) => void;
}

export interface PracticeConfig {
  difficulty: "easy" | "medium" | "hard" | "mixed";
  questionCount: number;
  mode: "practice" | "mock_test" | "timed_practice";
  timeLimit?: number; // in minutes
}

const difficultyOptions = [
  {
    value: "easy",
    label: "Easy",
    description: "Basic concepts and straightforward questions",
    icon: BookOpen,
    color: "bg-green-100 text-green-800 border-green-200",
    difficultyRange: [1, 2],
  },
  {
    value: "medium",
    label: "Medium",
    description: "Moderate difficulty with practical scenarios",
    icon: Target,
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    difficultyRange: [2, 4],
  },
  {
    value: "hard",
    label: "Hard",
    description: "Advanced concepts and complex scenarios",
    icon: Zap,
    color: "bg-red-100 text-red-800 border-red-200",
    difficultyRange: [4, 5],
  },
  {
    value: "mixed",
    label: "Mixed",
    description: "Combination of all difficulty levels",
    icon: Target,
    color: "bg-blue-100 text-blue-800 border-blue-200",
    difficultyRange: [1, 5],
  },
];

const modeOptions = [
  {
    value: "practice",
    label: "Practice Mode",
    description: "Learn at your own pace with immediate feedback",
    timeLimit: false,
  },
  {
    value: "timed_practice",
    label: "Timed Practice",
    description: "Practice with time pressure to simulate exam conditions",
    timeLimit: true,
  },
  {
    value: "mock_test",
    label: "Mock Test",
    description: "Full exam simulation with realistic timing",
    timeLimit: true,
  },
];

export function DifficultySelector({ certification, topic, onStartPractice }: DifficultySelectorProps) {
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("medium");
  const [selectedMode, setSelectedMode] = useState<string>("practice");
  const [questionCount, setQuestionCount] = useState([20]);
  const [timeLimit, setTimeLimit] = useState([30]);

  const selectedModeData = modeOptions.find(m => m.value === selectedMode);
  const selectedDifficultyData = difficultyOptions.find(d => d.value === selectedDifficulty);

  const handleStartPractice = () => {
    const config: PracticeConfig = {
      difficulty: selectedDifficulty as any,
      questionCount: questionCount[0],
      mode: selectedMode as any,
      timeLimit: selectedModeData?.timeLimit ? timeLimit[0] : undefined,
    };
    onStartPractice(config);
  };

  return (
    <div className="container py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Practice Setup</h1>
        <p className="text-muted-foreground">
          {certification.name} • {topic.name}
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Difficulty Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Difficulty Level
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {difficultyOptions.map((option) => {
              const Icon = option.icon;
              return (
                <div
                  key={option.value}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedDifficulty === option.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setSelectedDifficulty(option.value)}
                >
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 mt-0.5 text-primary" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{option.label}</span>
                        <Badge className={option.color}>
                          Level {option.difficultyRange[0]}-{option.difficultyRange[1]}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {option.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Mode Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Practice Mode
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {modeOptions.map((option) => (
              <div
                key={option.value}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  selectedMode === option.value
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
                onClick={() => setSelectedMode(option.value)}
              >
                <div className="mb-2">
                  <span className="font-semibold">{option.label}</span>
                  {option.timeLimit && (
                    <Badge variant="secondary" className="ml-2">
                      Timed
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {option.description}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Question Count */}
            <div className="space-y-3">
              <Label>Number of Questions: {questionCount[0]}</Label>
              <Slider
                value={questionCount}
                onValueChange={setQuestionCount}
                max={50}
                min={5}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>5</span>
                <span>25</span>
                <span>50</span>
              </div>
            </div>

            {/* Time Limit (if timed mode) */}
            {selectedModeData?.timeLimit && (
              <div className="space-y-3">
                <Label>Time Limit: {timeLimit[0]} minutes</Label>
                <Slider
                  value={timeLimit}
                  onValueChange={setTimeLimit}
                  max={120}
                  min={10}
                  step={5}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>10 min</span>
                  <span>60 min</span>
                  <span>120 min</span>
                </div>
              </div>
            )}

            {/* Summary */}
            <div className="p-4 bg-muted rounded-lg space-y-2">
              <h4 className="font-semibold">Practice Summary</h4>
              <div className="text-sm space-y-1">
                <p>
                  <span className="text-muted-foreground">Difficulty:</span>{" "}
                  {selectedDifficultyData?.label}
                </p>
                <p>
                  <span className="text-muted-foreground">Mode:</span>{" "}
                  {selectedModeData?.label}
                </p>
                <p>
                  <span className="text-muted-foreground">Questions:</span>{" "}
                  {questionCount[0]}
                </p>
                {selectedModeData?.timeLimit && (
                  <p>
                    <span className="text-muted-foreground">Time Limit:</span>{" "}
                    {timeLimit[0]} minutes
                  </p>
                )}
              </div>
            </div>

            <Button onClick={handleStartPractice} className="w-full" size="lg">
              Start Practice
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}