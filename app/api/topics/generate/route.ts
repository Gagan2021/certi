import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { z } from "zod";
import { getAIConfig, generateAICompletion } from "@/lib/ai-client";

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
});

// Helper to clean and parse JSON
function parsePartialJson(jsonString: string) {
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    // Basic repair for truncated arrays
    let fixed = jsonString.trim();
    if (fixed.startsWith('[') && !fixed.endsWith(']')) {
      fixed += ']';
    }
    // Try to close objects inside if needed - simplified
    if (fixed.startsWith('[') && fixed.endsWith('}')) {
      fixed += ']';
    }
    return JSON.parse(fixed);
  }
}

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

    // Generate topics using AI with retry logic
    const aiConfig = await getAIConfig("topic");
    let attempts = 0;
    const maxAttempts = 3;
    let topicsData: any[] = [];
    let success = false;

    while (attempts < maxAttempts && !success) {
      attempts++;
      try {
        const prompt = JSON.stringify({
          system_instruction: {
            role: "Lead Certification Curriculum Designer",
            objective: "Deconstruct the target certification into a complete, atomic list of study topics.",
            warning: "Do not summarize. Do not use generic terms like 'Basics of...'. Be specific to the service, tool, protocol, or concept names used in the official exam guide."
          },
          user_request: {
            target_certification: certification.name,
            official_guide_version: "Latest Available",
            request_type: "comprehensive_topic_extraction"
          },
          extraction_rules: {
            granularity: "Atomic (Lowest learnable unit)",
            coverage: "100% of Exam Domains",
            include: [
              "Core Services/Tools",
              "Specific Protocols/Standards",
              "Architecture Patterns",
              "Management & Troubleshooting Concepts"
            ],
            exclude: [
              "Generic introductions",
              "Marketing fluff",
              "History of the technology"
            ]
          },
          output_schema: {
            format: "JSON",
            structure: {
              exam_code: "String",
              total_domains: "Integer",
              curriculum: [
                {
                  "domain_name": "String (e.g., Networking)",
                  "weightage": "String (if known)",
                  "concepts": [
                    "String (e.g., VPC Peering Limitations)",
                    "String (e.g., BGP Route Selection)",
                    "String (e.g., Transit Gateway Flow Logs)"
                  ]
                }
              ]
            }
          }
        });

        // Call AI API
        const content = await generateAICompletion(aiConfig, [
          { role: "user", content: prompt }
        ], { maxTokens: 8000 });

        if (!content) throw new Error("Empty response");

        // Clean and Parse JSON
        let text = content.trim();
        text = text.replace(/```json\n?/g, "").replace(/```\n?/g, "");
        const jsonMatch = text.match(/\{[\s\S]*\}/); // Match object now
        const jsonString = jsonMatch ? jsonMatch[0] : text;

        try {
          const parsedData = JSON.parse(jsonString);
          if (parsedData.curriculum && Array.isArray(parsedData.curriculum)) {
            topicsData = parsedData.curriculum; // Map to flat list for processing
            success = true;
          } else if (Array.isArray(parsedData)) {
            topicsData = parsedData; // Fallback
            success = true;
          } else {
            throw new Error("Invalid structure");
          }
        } catch (parseError) {
          console.warn(`Attempt ${attempts} failed to parse JSON.`, parseError);
        }
      } catch (err) {
        console.error(`Attempt ${attempts} failed:`, err);
        if (attempts === maxAttempts) throw err;
      }
    }

    if (!topicsData || topicsData.length === 0) {
      return NextResponse.json({ error: "Failed to generate topics." }, { status: 500 });
    }

    // Create topics and concepts in database
    const createdTopics: GeneratedTopic[] = [];

    // Process sequentially to maintain order and prevent race conditions if any
    for (const topicData of topicsData) {
      // Validate structure - map domain_name to name
      const topicName = topicData.domain_name || topicData.name;
      if (!topicName) continue;

      const createdTopic = await prisma.topic.create({
        data: {
          name: topicName,
          slug: topicName
            .toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^\w-]/g, "") + `-${Date.now()}`, // Ensure uniqueness
          description: topicData.description || `Domain: ${topicName}`,
          certificationId: validatedData.certificationId,
          order: certification.topics.length + createdTopics.length,
        },
      });

      const concepts = [];
      if (Array.isArray(topicData.concepts)) {
        for (const conceptName of topicData.concepts) {
          try {
            const concept = await prisma.concept.create({
              data: {
                name: conceptName,
                slug: conceptName
                  .toLowerCase()
                  .replace(/\s+/g, "-")
                  .replace(/[^\w-]/g, "") + `-${Math.random().toString(36).substring(7)}`,
                topicId: createdTopic.id,
                weight: 1.0,
              },
            });
            concepts.push(concept);
          } catch (e) {
            console.error("Error creating concept", conceptName, e);
          }
        }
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
