import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// CSV Row validation schema
const csvRowSchema = z.object({
    question: z.string().min(10, "Question must be at least 10 characters"),
    option_a: z.string().min(1, "Option A is required"),
    option_b: z.string().min(1, "Option B is required"),
    option_c: z.string().optional(),
    option_d: z.string().optional(),
    option_e: z.string().optional(),
    correct_options: z.string().min(1, "Correct options are required (e.g., A or A,B)"),
    difficulty: z.enum(["1", "2", "3", "4", "5"]).optional().default("3"),
    explanation: z.string().optional(),
    topic_id: z.string().min(1, "Topic ID is required"),
    concept_ids: z.string().optional(), // comma-separated concept IDs
});

// Expected CSV headers
const REQUIRED_HEADERS = [
    "question",
    "option_a",
    "option_b",
    "correct_options",
    "topic_id",
];

const ALL_HEADERS = [
    "question",
    "option_a",
    "option_b",
    "option_c",
    "option_d",
    "option_e",
    "correct_options",
    "difficulty",
    "explanation",
    "topic_id",
    "concept_ids",
];

interface ParsedRow {
    question: string;
    option_a: string;
    option_b: string;
    option_c?: string;
    option_d?: string;
    option_e?: string;
    correct_options: string;
    difficulty?: string;
    explanation?: string;
    topic_id: string;
    concept_ids?: string;
}

interface ImportResult {
    success: boolean;
    row: number;
    question?: string;
    error?: string;
}

// Parse CSV content
function parseCSV(csvContent: string): { headers: string[]; rows: string[][] } {
    const lines = csvContent.split(/\r?\n/).filter(line => line.trim() !== "");

    if (lines.length < 2) {
        throw new Error("CSV must have at least a header row and one data row");
    }

    // Parse header
    const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());

    // Parse data rows
    const rows: string[][] = [];
    for (let i = 1; i < lines.length; i++) {
        const row = parseCSVLine(lines[i]);
        if (row.some(cell => cell.trim() !== "")) {
            rows.push(row);
        }
    }

    return { headers, rows };
}

// Parse a single CSV line (handles quoted fields with commas)
function parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];

        if (inQuotes) {
            if (char === '"' && nextChar === '"') {
                // Escaped quote
                current += '"';
                i++; // Skip next quote
            } else if (char === '"') {
                // End of quoted field
                inQuotes = false;
            } else {
                current += char;
            }
        } else {
            if (char === '"') {
                // Start of quoted field
                inQuotes = true;
            } else if (char === ",") {
                // Field separator
                result.push(current.trim());
                current = "";
            } else {
                current += char;
            }
        }
    }

    // Don't forget the last field
    result.push(current.trim());

    return result;
}

// Validate CSV headers
function validateHeaders(headers: string[]): { valid: boolean; missing: string[]; extra: string[] } {
    const normalizedHeaders = headers.map(h => h.toLowerCase().trim());

    const missing = REQUIRED_HEADERS.filter(h => !normalizedHeaders.includes(h));
    const extra = normalizedHeaders.filter(h => !ALL_HEADERS.includes(h));

    return {
        valid: missing.length === 0,
        missing,
        extra,
    };
}

// Convert row array to object
function rowToObject(headers: string[], row: string[]): Record<string, string> {
    const obj: Record<string, string> = {};
    headers.forEach((header, index) => {
        obj[header] = row[index] || "";
    });
    return obj;
}

// Parse correct options (e.g., "A" or "A,B,C")
function parseCorrectOptions(correctStr: string): string[] {
    return correctStr
        .toUpperCase()
        .split(",")
        .map(s => s.trim())
        .filter(s => ["A", "B", "C", "D", "E"].includes(s));
}

export async function POST(request: NextRequest) {
    try {
        // Check authentication and admin role
        const session = await getServerSession(authOptions);
        if (!session?.user?.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // Check if user is admin
        const adminUser = await prisma.adminUser.findUnique({
            where: { email: session.user.email || "" },
        });

        if (!adminUser || adminUser.role !== "ADMIN") {
            return NextResponse.json(
                { error: "Admin access required" },
                { status: 403 }
            );
        }

        // Get form data
        const formData = await request.formData();
        const file = formData.get("file") as File | null;

        if (!file) {
            return NextResponse.json(
                { error: "No file uploaded" },
                { status: 400 }
            );
        }

        // Validate file type
        if (!file.name.endsWith(".csv")) {
            return NextResponse.json(
                {
                    error: "Invalid file format. Only CSV files are accepted.",
                    hint: "Please download the template and use the correct format."
                },
                { status: 400 }
            );
        }

        // Read file content
        const csvContent = await file.text();

        // Parse CSV
        let parsed: { headers: string[]; rows: string[][] };
        try {
            parsed = parseCSV(csvContent);
        } catch (parseError: any) {
            return NextResponse.json(
                {
                    error: "Failed to parse CSV file",
                    details: parseError.message,
                    hint: "Please ensure the CSV is properly formatted. Download the template for reference."
                },
                { status: 400 }
            );
        }

        const { headers, rows } = parsed;

        // Validate headers
        const headerValidation = validateHeaders(headers);
        if (!headerValidation.valid) {
            return NextResponse.json(
                {
                    error: "CSV format does not meet required format",
                    missing_headers: headerValidation.missing,
                    extra_headers: headerValidation.extra.length > 0 ? headerValidation.extra : undefined,
                    required_headers: REQUIRED_HEADERS,
                    all_headers: ALL_HEADERS,
                    hint: "Please download the template to see the correct format."
                },
                { status: 400 }
            );
        }

        if (rows.length === 0) {
            return NextResponse.json(
                { error: "CSV file has no data rows" },
                { status: 400 }
            );
        }

        // Cache topic and concept IDs for validation
        const topicIds = new Set<string>();
        const conceptIds = new Set<string>();

        // Extract all topic and concept IDs from rows
        for (const row of rows) {
            const rowObj = rowToObject(headers, row);
            if (rowObj.topic_id) topicIds.add(rowObj.topic_id);
            if (rowObj.concept_ids) {
                rowObj.concept_ids.split(",").forEach(id => {
                    const trimmed = id.trim();
                    if (trimmed) conceptIds.add(trimmed);
                });
            }
        }

        // Validate topic IDs exist
        const existingTopics = await prisma.topic.findMany({
            where: { id: { in: Array.from(topicIds) } },
            select: { id: true, certificationId: true },
        });
        const existingTopicIds = new Set(existingTopics.map(t => t.id));
        const topicToCert = new Map(existingTopics.map(t => [t.id, t.certificationId]));

        // Validate concept IDs exist
        const existingConcepts = await prisma.concept.findMany({
            where: { id: { in: Array.from(conceptIds) } },
            select: { id: true },
        });
        const existingConceptIds = new Set(existingConcepts.map(c => c.id));

        // Process each row
        const results: ImportResult[] = [];
        let successCount = 0;
        let failCount = 0;

        for (let i = 0; i < rows.length; i++) {
            const rowNum = i + 2; // +2 because row 1 is header, and we're 1-indexed
            const row = rows[i];
            const rowObj = rowToObject(headers, row) as unknown as ParsedRow;

            try {
                // Validate row data
                const validation = csvRowSchema.safeParse(rowObj);
                if (!validation.success) {
                    const errorMessages = validation.error.errors.map(e => `${e.path.join(".")}: ${e.message}`);
                    throw new Error(errorMessages.join("; "));
                }

                const data = validation.data;

                // Check topic exists
                if (!existingTopicIds.has(data.topic_id)) {
                    throw new Error(`Topic ID "${data.topic_id}" does not exist`);
                }

                // Build options array
                const options: { text: string; isCorrect: boolean; order: number }[] = [];
                const correctOptions = parseCorrectOptions(data.correct_options);

                if (correctOptions.length === 0) {
                    throw new Error("At least one correct option is required (A, B, C, D, or E)");
                }

                const optionMap: Record<string, string | undefined> = {
                    A: data.option_a,
                    B: data.option_b,
                    C: data.option_c,
                    D: data.option_d,
                    E: data.option_e,
                };

                let order = 0;
                for (const [letter, text] of Object.entries(optionMap)) {
                    if (text && text.trim()) {
                        options.push({
                            text: text.trim(),
                            isCorrect: correctOptions.includes(letter),
                            order: order++,
                        });
                    }
                }

                if (options.length < 2) {
                    throw new Error("At least 2 options are required");
                }

                const hasCorrect = options.some(o => o.isCorrect);
                if (!hasCorrect) {
                    throw new Error(`Correct options "${data.correct_options}" do not match any provided options`);
                }

                // Parse concept IDs
                const conceptIdList: string[] = [];
                if (data.concept_ids) {
                    const ids = data.concept_ids.split(",").map(id => id.trim()).filter(id => id);
                    for (const id of ids) {
                        if (!existingConceptIds.has(id)) {
                            throw new Error(`Concept ID "${id}" does not exist`);
                        }
                        conceptIdList.push(id);
                    }
                }

                // Create question
                await prisma.question.create({
                    data: {
                        question: data.question,
                        topicId: data.topic_id,
                        certificationId: topicToCert.get(data.topic_id) || null,
                        difficulty: parseInt(data.difficulty || "3"),
                        explanation: data.explanation || null,
                        options: {
                            create: options,
                        },
                        concepts: conceptIdList.length > 0 ? {
                            create: conceptIdList.map(conceptId => ({ conceptId })),
                        } : undefined,
                    },
                });

                results.push({
                    success: true,
                    row: rowNum,
                    question: data.question.substring(0, 50) + (data.question.length > 50 ? "..." : ""),
                });
                successCount++;

            } catch (error: any) {
                results.push({
                    success: false,
                    row: rowNum,
                    question: rowObj.question?.substring(0, 50) + (rowObj.question?.length > 50 ? "..." : ""),
                    error: error.message,
                });
                failCount++;
            }
        }

        return NextResponse.json({
            message: `Import completed: ${successCount} successful, ${failCount} failed`,
            summary: {
                total: rows.length,
                success: successCount,
                failed: failCount,
            },
            results,
        });

    } catch (error: any) {
        console.error("Error in bulk import:", error);
        return NextResponse.json(
            { error: "Failed to process bulk import", details: error.message },
            { status: 500 }
        );
    }
}
