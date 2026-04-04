"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
    Upload,
    Download,
    FileSpreadsheet,
    CheckCircle2,
    XCircle,
    AlertCircle,
    Loader2,
    FileText,
    Info
} from "lucide-react";

interface ImportResult {
    success: boolean;
    row: number;
    question?: string;
    error?: string;
}

interface ImportResponse {
    message: string;
    summary: {
        total: number;
        success: number;
        failed: number;
    };
    results: ImportResult[];
}

interface ErrorResponse {
    error: string;
    missing_headers?: string[];
    extra_headers?: string[];
    required_headers?: string[];
    all_headers?: string[];
    hint?: string;
    details?: string;
}

export function QuestionBulkImport() {
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [importResult, setImportResult] = useState<ImportResponse | null>(null);
    const [error, setError] = useState<ErrorResponse | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const droppedFile = e.dataTransfer.files[0];
            if (droppedFile.name.endsWith(".csv")) {
                setFile(droppedFile);
                setError(null);
                setImportResult(null);
            } else {
                setError({ error: "Only CSV files are accepted", hint: "Please upload a .csv file" });
            }
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            if (selectedFile.name.endsWith(".csv")) {
                setFile(selectedFile);
                setError(null);
                setImportResult(null);
            } else {
                setError({ error: "Only CSV files are accepted", hint: "Please upload a .csv file" });
            }
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setIsUploading(true);
        setError(null);
        setImportResult(null);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch("/api/questions/bulk-import", {
                method: "POST",
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data as ErrorResponse);
            } else {
                setImportResult(data as ImportResponse);
            }
        } catch (err: any) {
            setError({ error: "Failed to upload file", details: err.message });
        } finally {
            setIsUploading(false);
        }
    };

    const downloadTemplate = () => {
        window.open("/api/questions/bulk-import/template", "_blank");
    };

    const downloadTemplateJSON = () => {
        window.open("/api/questions/bulk-import/template?format=json&include_ids=true", "_blank");
    };

    const resetForm = () => {
        setFile(null);
        setError(null);
        setImportResult(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Bulk Import Questions</h2>
                    <p className="text-muted-foreground">
                        Import multiple questions at once using a CSV file
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={downloadTemplate}>
                        <Download className="mr-2 h-4 w-4" />
                        Download CSV Template
                    </Button>
                    <Button variant="outline" onClick={downloadTemplateJSON}>
                        <FileText className="mr-2 h-4 w-4" />
                        View Format (JSON)
                    </Button>
                </div>
            </div>

            {/* Instructions Card */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <Info className="h-5 w-5 text-blue-500" />
                        How to Import Questions
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
                        <li>Download the CSV template using the button above</li>
                        <li>Open the template in Excel, Google Sheets, or any spreadsheet software</li>
                        <li>Fill in your questions following the format. Required columns:
                            <span className="font-mono text-xs ml-1 bg-muted px-1 rounded">question, option_a, option_b, correct_options, topic_id</span>
                        </li>
                        <li>Get Topic IDs from the Topics page in Admin Panel</li>
                        <li>Save as CSV and upload below</li>
                    </ol>
                </CardContent>
            </Card>

            {/* Upload Card */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileSpreadsheet className="h-5 w-5" />
                        Upload CSV File
                    </CardTitle>
                    <CardDescription>
                        Drag and drop your CSV file or click to browse
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {/* Drag and Drop Zone */}
                    <div
                        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${dragActive
                                ? "border-primary bg-primary/5"
                                : file
                                    ? "border-green-500 bg-green-50 dark:bg-green-950/20"
                                    : "border-muted-foreground/25 hover:border-muted-foreground/50"
                            }`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv"
                            onChange={handleFileChange}
                            className="hidden"
                            id="csv-upload"
                        />

                        {file ? (
                            <div className="space-y-2">
                                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
                                <p className="font-medium">{file.name}</p>
                                <p className="text-sm text-muted-foreground">
                                    {(file.size / 1024).toFixed(2)} KB
                                </p>
                                <Button variant="outline" size="sm" onClick={resetForm}>
                                    Choose Different File
                                </Button>
                            </div>
                        ) : (
                            <label htmlFor="csv-upload" className="cursor-pointer">
                                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                <p className="text-lg font-medium">Drop your CSV file here</p>
                                <p className="text-sm text-muted-foreground mt-1">
                                    or click to browse
                                </p>
                            </label>
                        )}
                    </div>

                    {/* Upload Button */}
                    {file && !importResult && (
                        <div className="mt-4 flex justify-center">
                            <Button onClick={handleUpload} disabled={isUploading} size="lg">
                                {isUploading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Importing...
                                    </>
                                ) : (
                                    <>
                                        <Upload className="mr-2 h-4 w-4" />
                                        Import Questions
                                    </>
                                )}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Error Display */}
            {error && (
                <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertTitle>Import Failed</AlertTitle>
                    <AlertDescription className="mt-2 space-y-2">
                        <p className="font-medium">{error.error}</p>

                        {error.missing_headers && error.missing_headers.length > 0 && (
                            <div>
                                <p className="text-sm">Missing required headers:</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {error.missing_headers.map((h) => (
                                        <Badge key={h} variant="destructive">{h}</Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {error.required_headers && (
                            <div>
                                <p className="text-sm">Required headers:</p>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {error.required_headers.map((h) => (
                                        <Badge key={h} variant="outline">{h}</Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {error.hint && (
                            <p className="text-sm mt-2">
                                <span className="font-medium">Hint:</span> {error.hint}
                            </p>
                        )}

                        {error.details && (
                            <p className="text-sm font-mono bg-destructive/10 p-2 rounded">{error.details}</p>
                        )}
                    </AlertDescription>
                </Alert>
            )}

            {/* Success Result */}
            {importResult && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            {importResult.summary.failed === 0 ? (
                                <CheckCircle2 className="h-5 w-5 text-green-500" />
                            ) : (
                                <AlertCircle className="h-5 w-5 text-yellow-500" />
                            )}
                            Import Complete
                        </CardTitle>
                        <CardDescription>{importResult.message}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Summary */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="text-center p-4 bg-muted rounded-lg">
                                <p className="text-2xl font-bold">{importResult.summary.total}</p>
                                <p className="text-sm text-muted-foreground">Total Rows</p>
                            </div>
                            <div className="text-center p-4 bg-green-100 dark:bg-green-950/30 rounded-lg">
                                <p className="text-2xl font-bold text-green-600">{importResult.summary.success}</p>
                                <p className="text-sm text-muted-foreground">Successful</p>
                            </div>
                            <div className="text-center p-4 bg-red-100 dark:bg-red-950/30 rounded-lg">
                                <p className="text-2xl font-bold text-red-600">{importResult.summary.failed}</p>
                                <p className="text-sm text-muted-foreground">Failed</p>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>Success Rate</span>
                                <span>{Math.round((importResult.summary.success / importResult.summary.total) * 100)}%</span>
                            </div>
                            <Progress
                                value={(importResult.summary.success / importResult.summary.total) * 100}
                                className="h-2"
                            />
                        </div>

                        {/* Details Table */}
                        <div className="border rounded-lg overflow-hidden">
                            <div className="max-h-[400px] overflow-y-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted sticky top-0">
                                        <tr>
                                            <th className="text-left p-3">Row</th>
                                            <th className="text-left p-3">Status</th>
                                            <th className="text-left p-3">Question</th>
                                            <th className="text-left p-3">Details</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {importResult.results.map((result, idx) => (
                                            <tr key={idx} className={`border-t ${result.success ? "" : "bg-red-50 dark:bg-red-950/20"}`}>
                                                <td className="p-3">{result.row}</td>
                                                <td className="p-3">
                                                    {result.success ? (
                                                        <Badge variant="default" className="bg-green-500">Success</Badge>
                                                    ) : (
                                                        <Badge variant="destructive">Failed</Badge>
                                                    )}
                                                </td>
                                                <td className="p-3 max-w-[300px] truncate">{result.question || "-"}</td>
                                                <td className="p-3 text-xs text-muted-foreground max-w-[300px]">
                                                    {result.error || "Imported successfully"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Import More Button */}
                        <div className="flex justify-center pt-4">
                            <Button onClick={resetForm}>
                                Import More Questions
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
