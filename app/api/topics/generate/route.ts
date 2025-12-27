import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import OpenAI from "openai";

interface GeneratedTopic {
  id: string;
  name: string;
  description?: string;
  concepts: Array<{
    id: string;
    name: string;
  }>;
}

const generateTopicsSchema = z.object({
  certificationId: z.string().min(1),
  count: z.number().min(1).max(20).default(10),
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = generateTopicsSchema.parse(body);

    // Get certification details
    const certification = await prisma.certification.findUnique({
      where: { id: validatedData.certificationId },
      include: {
        topics: true,
      },
    });

    if (!certification) {
      return NextResponse.json(
        { error: "Certification not found" },
        { status: 404 }
      );
    }

    // Generate topics using OpenAI
    const prompt = `Generate ${validatedData.count} important topics for the ${certification.name} certification exam. 
    
    These topics should:
    1. Cover core concepts and skills tested in the exam
    2. Be specific and actionable
    3. Follow a logical learning progression
    4. Include both theoretical and practical topics
    
    Already existing topics: ${certification.topics.map((t) => t.name).join(", ") || "None"}
    
    Return ONLY a JSON array with this exact format, no other text:
    [
      {
        "name": "Topic Name",
        "description": "Brief description of what this topic covers",
        "concepts": ["Concept 1", "Concept 2", "Concept 3"]
      }
    ]`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from OpenAI");
    }

    // Parse the JSON response
    let topicsData;
    try {
      // Extract JSON from the response (in case there's extra text)
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("No JSON array found in response");
      }
      topicsData = JSON.parse(jsonMatch[0]);
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", content);
      throw new Error("Failed to parse generated topics");
    }

    // Create topics and concepts in database
    const createdTopics: GeneratedTopic[] = [];

    for (const topicData of topicsData) {
      // Create topic
      const createdTopic = await prisma.topic.create({
        data: {
          name: topicData.name,
          slug: topicData.name
            .toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^\w-]/g, ""),
          description: topicData.description,
          certificationId: validatedData.certificationId,
          order: certification.topics.length + createdTopics.length,
        },
      });

      // Create concepts for this topic
      const concepts = [];
      for (const conceptName of topicData.concepts || []) {
        const concept = await prisma.concept.create({
          data: {
            name: conceptName,
            slug: conceptName
              .toLowerCase()
              .replace(/\s+/g, "-")
              .replace(/[^\w-]/g, ""),
            topicId: createdTopic.id,
            weight: 1.0,
          },
        });
        concepts.push(concept);
      }

      createdTopics.push({
        id: createdTopic.id,
        name: createdTopic.name,
        description: createdTopic.description || undefined,
        concepts,
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Generated ${createdTopics.length} topics with concepts`,
        topics: createdTopics,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    console.error("Error generating topics:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to generate topics",
      },
      { status: 500 }
    );
  }
}
