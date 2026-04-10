import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const studyPlanSchema = z.object({
  certificationId: z.string().min(1, "Certification ID is required"),
  examDate: z.string().min(1, "Exam date is required"),
  hoursPerDay: z.number().min(0.5, "Minimum 0.5 hours per day").max(12, "Maximum 12 hours per day"),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const isActive = searchParams.get("active") === "true";

    const where = {
      userId: session.user.id,
      ...(isActive && { isActive: true }),
    };

    const studyPlans = await prisma.studyPlan.findMany({
      where,
      include: {
        certification: {
          include: {
            topics: {
              orderBy: { order: "asc" },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(studyPlans);
  } catch (error) {
    console.error("Error fetching study plans:", error);
    return NextResponse.json(
      { error: "Failed to fetch study plans" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = studyPlanSchema.parse(body);

    // Check if certification exists
    const certification = await prisma.certification.findUnique({
      where: { id: validatedData.certificationId },
      include: {
        topics: {
          orderBy: { order: "asc" },
          include: {
            concepts: true,
          },
        },
      },
    });

    if (!certification) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    // Generate AI-powered study plan
    const examDate = new Date(validatedData.examDate);
    const today = new Date();
    const daysUntilExam = Math.ceil(
      (examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysUntilExam <= 0) {
      return NextResponse.json(
        { error: "Exam date must be in the future" },
        { status: 400 }
      );
    }

    // Get user's weak concepts for this certification
    const weakConcepts = await prisma.weakConceptStats.findMany({
      where: {
        userId: session.user.id,
        concept: {
          topic: {
            certificationId: validatedData.certificationId,
          },
        },
      },
      include: {
        concept: {
          include: {
            topic: true,
          },
        },
      },
      orderBy: [
        { confusionCount: "desc" },
        { attemptCount: "desc" },
      ],
    });

    // Generate study plan
    const plan = generateStudyPlan({
      certification,
      daysUntilExam,
      hoursPerDay: validatedData.hoursPerDay,
      weakConcepts,
    });

    // Create study plan
    const studyPlan = await prisma.studyPlan.create({
      data: {
        userId: session.user.id,
        certificationId: validatedData.certificationId,
        examDate,
        hoursPerDay: validatedData.hoursPerDay,
        plan: plan as any,
        isActive: true,
      },
      include: {
        certification: true,
      },
    });

    return NextResponse.json(studyPlan, { status: 201 });
  } catch (error: any) {
    console.error("Error creating study plan:", error);
    
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: error.errors[0]?.message || "Invalid input data" },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to create study plan" },
      { status: 500 }
    );
  }
}

function generateStudyPlan({
  certification,
  daysUntilExam,
  hoursPerDay,
  weakConcepts,
}: {
  certification: any;
  daysUntilExam: number;
  hoursPerDay: number;
  weakConcepts: any[];
}) {
  const totalHours = daysUntilExam * hoursPerDay;
  const topics = certification.topics;
  
  // Calculate weeks
  const weeksUntilExam = Math.ceil(daysUntilExam / 7);
  
  // Allocate time based on topic complexity and weak concepts
  const topicAllocations = topics.map((topic: any) => {
    const conceptCount = topic.concepts.length;
    const weakConceptsInTopic = weakConcepts.filter(
      wc => wc.concept.topicId === topic.id
    ).length;
    
    // Base allocation based on concept count
    let baseHours = Math.max(2, conceptCount * 0.5);
    
    // Increase time for topics with weak concepts
    if (weakConceptsInTopic > 0) {
      baseHours *= (1 + weakConceptsInTopic * 0.3);
    }
    
    return {
      topicId: topic.id,
      topicName: topic.name,
      conceptCount,
      weakConceptsCount: weakConceptsInTopic,
      allocatedHours: Math.round(baseHours * 10) / 10,
    };
  });
  
  // Normalize allocations to fit total hours (reserve 20% for mock tests)
  const studyHours = totalHours * 0.8;
  const totalAllocated = topicAllocations.reduce((sum: number, t: any) => sum + t.allocatedHours, 0);
  const scaleFactor = studyHours / totalAllocated;
  
  topicAllocations.forEach((topic: any) => {
    topic.allocatedHours = Math.round(topic.allocatedHours * scaleFactor * 10) / 10;
  });
  
  // Generate weekly schedule
  const weeklySchedule = [];
  let currentTopicIndex = 0;
  let remainingHoursForCurrentTopic = topicAllocations[0]?.allocatedHours || 0;
  
  for (let week = 1; week <= weeksUntilExam; week++) {
    const weeklyHours = hoursPerDay * 7;
    const studyHoursThisWeek = weeklyHours * 0.8; // 80% study, 20% practice
    const practiceHoursThisWeek = weeklyHours * 0.2;
    
    const weekTopics = [];
    let hoursAssigned = 0;
    
    while (hoursAssigned < studyHoursThisWeek && currentTopicIndex < topicAllocations.length) {
      const currentTopic = topicAllocations[currentTopicIndex];
      const hoursToAssign = Math.min(
        remainingHoursForCurrentTopic,
        studyHoursThisWeek - hoursAssigned
      );
      
      if (hoursToAssign > 0) {
        weekTopics.push({
          topicName: currentTopic.topicName,
          hours: hoursToAssign,
          focus: remainingHoursForCurrentTopic === currentTopic.allocatedHours ? "introduction" : "continuation",
        });
        
        hoursAssigned += hoursToAssign;
        remainingHoursForCurrentTopic -= hoursToAssign;
      }
      
      if (remainingHoursForCurrentTopic <= 0) {
        currentTopicIndex++;
        if (currentTopicIndex < topicAllocations.length) {
          remainingHoursForCurrentTopic = topicAllocations[currentTopicIndex].allocatedHours;
        }
      }
    }
    
    // Add practice/mock test recommendations
    const practiceRecommendations = [];
    if (week <= 2) {
      practiceRecommendations.push("Topic-wise practice questions");
    } else if (week <= weeksUntilExam - 1) {
      practiceRecommendations.push("Mixed practice questions", "Mini mock tests");
    } else {
      practiceRecommendations.push("Full mock tests", "Review weak areas");
    }
    
    weeklySchedule.push({
      week,
      topics: weekTopics,
      practiceHours: Math.round(practiceHoursThisWeek * 10) / 10,
      practiceRecommendations,
      totalHours: weeklyHours,
    });
  }
  
  return {
    summary: {
      totalDays: daysUntilExam,
      totalHours,
      studyHours: Math.round(studyHours * 10) / 10,
      practiceHours: Math.round((totalHours - studyHours) * 10) / 10,
      topicsCount: topics.length,
      weakConceptsCount: weakConcepts.length,
    },
    topicAllocations,
    weeklySchedule,
    recommendations: [
      "Start with topics you're weakest in",
      "Take regular mock tests to track progress",
      "Review explanations for incorrect answers",
      "Focus on time management in the final weeks",
      "Take a full mock test 2-3 days before the exam",
    ],
  };
}