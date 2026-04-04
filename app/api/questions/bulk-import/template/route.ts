import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// CSV Template content
const CSV_TEMPLATE_HEADER = `question,option_a,option_b,option_c,option_d,option_e,correct_options,difficulty,explanation,topic_id,concept_ids`;

const CSV_TEMPLATE_EXAMPLE = `"Which AWS service is used for object storage?","Amazon S3","Amazon EBS","Amazon EFS","Amazon Glacier","","A","3","Amazon S3 (Simple Storage Service) is AWS's object storage service designed for storing and retrieving any amount of data.","TOPIC_ID_HERE","CONCEPT_ID_1,CONCEPT_ID_2"
"What is the maximum size of an S3 object?","5 GB","5 TB","5 PB","Unlimited","","B","4","The maximum size of a single object in S3 is 5 TB (terabytes).","TOPIC_ID_HERE",""
"Which of the following are valid S3 storage classes? (Select TWO)","S3 Standard","S3 Premium","S3 Intelligent-Tiering","S3 Basic","","A,C","3","S3 Standard and S3 Intelligent-Tiering are valid storage classes. S3 Premium and S3 Basic do not exist.","TOPIC_ID_HERE",""`;

const CSV_INSTRUCTIONS = `
# ================================
# CertiPrep Question Import Template
# ================================
#
# INSTRUCTIONS:
# 1. Delete these instruction lines (lines starting with #) before importing
# 2. Keep the header row as the first line
# 3. Fill in your questions following the example format
#
# COLUMN DESCRIPTIONS:
# - question: The question text (required, min 10 characters)
# - option_a: First answer option (required)
# - option_b: Second answer option (required)
# - option_c: Third answer option (optional)
# - option_d: Fourth answer option (optional)
# - option_e: Fifth answer option (optional)
# - correct_options: Correct answer(s) - use A,B,C,D,E (required)
#                    For multiple correct answers, use comma: "A,C"
# - difficulty: 1 (Easy) to 5 (Expert), default is 3 (optional)
# - explanation: Explanation for the correct answer (optional)
# - topic_id: The Topic ID where this question belongs (required)
#             Get Topic IDs from Admin Panel > Topics
# - concept_ids: Comma-separated Concept IDs (optional)
#                Get Concept IDs from Admin Panel > Concepts
#
# TIPS:
# - Use double quotes for fields containing commas
# - Escape quotes inside text with double quotes ("")
# - Leave optional fields empty but keep the comma
# - At least 2 options (option_a, option_b) are required
#
# ================================

`;

export async function GET(request: NextRequest) {
    try {
        // Check authentication
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const format = searchParams.get("format") || "csv";
        const includeInstructions = searchParams.get("instructions") !== "false";
        const includeExamples = searchParams.get("examples") !== "false";
        const includeIds = searchParams.get("include_ids") === "true";

        if (format === "json") {
            // Return template structure as JSON
            const template = {
                description: "CertiPrep Question Import Template",
                columns: [
                    { name: "question", type: "string", required: true, description: "The question text (min 10 characters)" },
                    { name: "option_a", type: "string", required: true, description: "First answer option" },
                    { name: "option_b", type: "string", required: true, description: "Second answer option" },
                    { name: "option_c", type: "string", required: false, description: "Third answer option" },
                    { name: "option_d", type: "string", required: false, description: "Fourth answer option" },
                    { name: "option_e", type: "string", required: false, description: "Fifth answer option" },
                    { name: "correct_options", type: "string", required: true, description: "Correct answer(s): A, B, C, D, E or comma-separated like A,C" },
                    { name: "difficulty", type: "number", required: false, description: "1 (Easy) to 5 (Expert), default 3" },
                    { name: "explanation", type: "string", required: false, description: "Explanation for the correct answer" },
                    { name: "topic_id", type: "string", required: true, description: "Topic ID from Admin Panel" },
                    { name: "concept_ids", type: "string", required: false, description: "Comma-separated Concept IDs" },
                ],
                example: {
                    question: "Which AWS service is used for object storage?",
                    option_a: "Amazon S3",
                    option_b: "Amazon EBS",
                    option_c: "Amazon EFS",
                    option_d: "Amazon Glacier",
                    option_e: "",
                    correct_options: "A",
                    difficulty: "3",
                    explanation: "Amazon S3 is AWS's object storage service.",
                    topic_id: "<TOPIC_ID>",
                    concept_ids: "<CONCEPT_ID_1>,<CONCEPT_ID_2>",
                },
            };

            // Optionally include available IDs
            if (includeIds) {
                const [topics, concepts] = await Promise.all([
                    prisma.topic.findMany({
                        select: { id: true, name: true, certification: { select: { name: true } } },
                        orderBy: { name: "asc" },
                    }),
                    prisma.concept.findMany({
                        select: { id: true, name: true, topic: { select: { name: true } } },
                        orderBy: { name: "asc" },
                    }),
                ]);

                return NextResponse.json({
                    ...template,
                    available_topics: topics.map(t => ({
                        id: t.id,
                        name: t.name,
                        certification: t.certification.name,
                    })),
                    available_concepts: concepts.map(c => ({
                        id: c.id,
                        name: c.name,
                        topic: c.topic.name,
                    })),
                });
            }

            return NextResponse.json(template);
        }

        // Generate CSV template
        let csvContent = "";

        if (includeInstructions) {
            csvContent += CSV_INSTRUCTIONS;
        }

        csvContent += CSV_TEMPLATE_HEADER + "\n";

        if (includeExamples) {
            csvContent += CSV_TEMPLATE_EXAMPLE + "\n";
        }

        // Return as downloadable file
        const headers = new Headers();
        headers.set("Content-Type", "text/csv; charset=utf-8");
        headers.set("Content-Disposition", 'attachment; filename="certiprep_question_import_template.csv"');

        return new NextResponse(csvContent, {
            status: 200,
            headers,
        });

    } catch (error: any) {
        console.error("Error generating template:", error);
        return NextResponse.json(
            { error: "Failed to generate template" },
            { status: 500 }
        );
    }
}
