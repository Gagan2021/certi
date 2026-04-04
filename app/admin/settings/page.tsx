"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Save, Bot, Sparkles, FileText, HelpCircle, BookOpen, CheckCircle2, BarChart3, Globe, Code2, AlertCircle } from "lucide-react";
import { RedirectManager } from "./redirect-manager";


// Available AI Providers
const AI_PROVIDERS = [
    {
        id: "openai",
        name: "OpenAI",
        models: [
            "gpt-5-pro",
            "gpt-5",
            "gpt-4o",
            "gpt-4o-mini",
            "o1-preview",
            "o1-mini",
            "gpt-4-turbo",
            "gpt-3.5-turbo"
        ]
    },
    {
        id: "anthropic",
        name: "Anthropic",
        models: [
            "claude-3-5-sonnet-20241022",
            "claude-3-5-haiku-20241022",
            "claude-3-opus-20240229",
            "claude-3-sonnet-20240229",
            "claude-3-haiku-20240307"
        ]
    },
    {
        id: "google",
        name: "Google Gemini",
        models: [
            "gemini-1.5-pro",
            "gemini-1.5-flash",
            "gemini-1.5-flash-8b",
            "gemini-1.0-pro"
        ]
    },
    {
        id: "xai",
        name: "xAI (Grok)",
        models: [
            "grok-beta",
            "grok-vision-beta"
        ]
    },
    {
        id: "groq",
        name: "Groq",
        models: [
            "llama-3.3-70b-versatile",
            "llama-3.1-70b-versatile",
            "llama-3.1-8b-instant",
            "mixtral-8x7b-32768",
            "gemma2-9b-it"
        ]
    },
    {
        id: "mistral",
        name: "Mistral AI",
        models: [
            "mistral-large-latest",
            "pixtral-12b-2409",
            "open-mistral-nemo",
            "open-mixtral-8x22b"
        ]
    },
    {
        id: "deepseek",
        name: "DeepSeek",
        models: [
            "deepseek-chat",
            "deepseek-coder"
        ]
    }
];

// Task Types
const AI_TASKS = [
    { id: "mock", label: "Mock Test Generation", icon: Sparkles, envProvider: "AI_MOCK_GENERATION_PROVIDER", envModel: "AI_MOCK_GENERATION_MODEL" },
    { id: "blog", label: "Blog Generation", icon: FileText, envProvider: "AI_BLOG_GENERATION_PROVIDER", envModel: "AI_BLOG_GENERATION_MODEL" },
    { id: "question", label: "Question Generation", icon: HelpCircle, envProvider: "AI_QUESTION_GENERATION_PROVIDER", envModel: "AI_QUESTION_GENERATION_MODEL" },
    { id: "topic", label: "Topic Generation", icon: BookOpen, envProvider: "AI_TOPIC_GENERATION_PROVIDER", envModel: "AI_TOPIC_GENERATION_MODEL" },
    { id: "verification", label: "Answer Verification (Audit)", icon: CheckCircle2, envProvider: "AI_VERIFICATION_PROVIDER", envModel: "AI_VERIFICATION_MODEL" },
];

interface AISettings {
    [taskId: string]: {
        provider: string;
        model: string;
    };
}

// Admin Management Component
function AdminManagement() {
    const { toast } = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [admins, setAdmins] = useState<any[]>([]);
    const [searching, setSearching] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadAdmins();
    }, []);

    const loadAdmins = async () => {
        try {
            const res = await fetch("/api/admin/users?type=admins");
            if (res.ok) {
                const data = await res.json();
                setAdmins(data.users || []);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const searchUsers = async () => {
        if (!searchQuery.trim()) return;
        setSearching(true);
        try {
            const res = await fetch(`/api/admin/users?query=${encodeURIComponent(searchQuery)}`);
            if (res.ok) {
                const data = await res.json();
                // Filter out existing admins from search results to avoid confusion
                const users = (data.users || []).filter((u: any) => u.role !== 'ADMIN');
                setSearchResults(users);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setSearching(false);
        }
    };

    const toggleRole = async (userId: string, action: 'promote' | 'demote') => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, action }),
            });

            if (res.ok) {
                toast({
                    title: "Success",
                    description: `User has been ${action}d successfully.`,
                });
                await loadAdmins();
                setSearchResults([]);
                setSearchQuery("");
            } else {
                const err = await res.json();
                throw new Error(err.error || "Failed");
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <Label>Add New Admin</Label>
                <div className="flex gap-2">
                    <Input
                        placeholder="Search by email or name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && searchUsers()}
                    />
                    <Button onClick={searchUsers} disabled={searching} variant="secondary">
                        {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
                    </Button>
                </div>

                {searchResults.length > 0 && (
                    <div className="border rounded-md p-2 space-y-2 max-h-48 overflow-y-auto">
                        <p className="text-xs text-muted-foreground px-2 py-1">Search Results:</p>
                        {searchResults.map(user => (
                            <div key={user.id} className="flex items-center justify-between p-2 hover:bg-muted rounded-md border border-transparent hover:border-border">
                                <div className="flex items-center gap-3">
                                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                                        {user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase()}
                                    </div>
                                    <div className="text-sm">
                                        <div className="font-medium">{user.name || "Unknown"}</div>
                                        <div className="text-xs text-muted-foreground">{user.email}</div>
                                    </div>
                                </div>
                                <Button size="sm" onClick={() => toggleRole(user.id, 'promote')} disabled={loading}>
                                    Make Admin
                                </Button>
                            </div>
                        ))}
                    </div>
                )}

                {searchQuery && searchResults.length === 0 && !searching && (
                    <p className="text-sm text-muted-foreground italic">No non-admin users found.</p>
                )}
            </div>

            <div className="space-y-4 pt-4 border-t">
                <Label>Current Administrators</Label>
                <div className="grid gap-3">
                    {admins.map(admin => (
                        <div key={admin.id} className="flex items-center justify-between p-3 border rounded-lg bg-card text-card-foreground shadow-sm">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                                    {admin.name?.[0]?.toUpperCase() || "A"}
                                </div>
                                <div>
                                    <div className="font-medium">{admin.name} {admin.email === process.env.ADMIN_EMAIL && "(You)"}</div>
                                    <div className="text-xs text-muted-foreground">{admin.email}</div>
                                </div>
                            </div>
                            <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive hover:bg-destructive hover:text-white border-destructive/20"
                                onClick={() => toggleRole(admin.id, 'demote')}
                                disabled={loading || admin.email === process.env.ADMIN_EMAIL} // Cannot demote super admin from UI easily
                            >
                                Remove
                            </Button>
                        </div>
                    ))}
                    {admins.length === 0 && (
                        <p className="text-muted-foreground text-sm">No admins found (except possibly super admin).</p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function SettingsPage() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    // AI Settings State
    const [aiSettings, setAiSettings] = useState<AISettings>({
        mock: { provider: "anthropic", model: "claude-4-sonnet" },
        blog: { provider: "anthropic", model: "claude-4-sonnet" },
        question: { provider: "anthropic", model: "claude-4-sonnet" },
        topic: { provider: "anthropic", model: "claude-4-sonnet" },
        verification: { provider: "xai", model: "grok-beta" },
    });

    // System Settings State
    const [systemSettings, setSystemSettings] = useState({
        maintenanceMode: false,
        publicRegistration: false,
    });

    // SEO & Analytics Settings State
    const [seoSettings, setSeoSettings] = useState({
        googleAnalyticsId: "",
        adsenseClientId: "",
        googleSiteVerification: "",
    });
    const [savingSeo, setSavingSeo] = useState(false);

    // Load settings from API on mount
    useEffect(() => {
        const fetchSettings = async () => {
            setLoading(true);
            try {
                const res = await fetch("/api/admin/settings");
                if (res.ok) {
                    const data = await res.json();
                    if (data.aiSettings) {
                        setAiSettings(data.aiSettings);
                    }
                    if (data.systemSettings) {
                        setSystemSettings(data.systemSettings);
                    }
                    if (data.seoSettings) {
                        setSeoSettings(data.seoSettings);
                    }
                }
            } catch (error) {
                console.error("Failed to load settings:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    const handleProviderChange = (taskId: string, provider: string) => {
        const providerData = AI_PROVIDERS.find(p => p.id === provider);
        setAiSettings(prev => ({
            ...prev,
            [taskId]: {
                provider,
                model: providerData?.models[0] || ""
            }
        }));
    };

    const handleModelChange = (taskId: string, model: string) => {
        setAiSettings(prev => ({
            ...prev,
            [taskId]: {
                ...prev[taskId],
                model
            }
        }));
    };

    const saveSettings = async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/admin/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ aiSettings }),
            });

            if (res.ok) {
                toast({
                    title: "Settings Saved",
                    description: "AI model configuration has been updated.",
                });
            } else {
                throw new Error("Failed to save");
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to save settings. Please try again.",
                variant: "destructive",
            });
        } finally {
            setSaving(false);
        }
    };

    const toggleSystemSetting = async (key: 'maintenanceMode' | 'publicRegistration') => {
        const newValue = !systemSettings[key];

        // Optimistic update
        setSystemSettings(prev => ({
            ...prev,
            [key]: newValue
        }));

        try {
            const res = await fetch("/api/admin/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    systemSettings: {
                        [key]: newValue
                    }
                }),
            });

            if (res.ok) {
                toast({
                    title: "Setting Updated",
                    description: `${key === 'maintenanceMode' ? 'Maintenance Mode' : 'Public Registration'} has been ${newValue ? 'enabled' : 'disabled'}.`,
                });
            } else {
                throw new Error("Failed to update");
            }
        } catch (error) {
            // Revert on error
            setSystemSettings(prev => ({
                ...prev,
                [key]: !newValue
            }));

            toast({
                title: "Error",
                description: "Failed to update setting.",
                variant: "destructive",
            });
        }
    };

    const saveSeoSettings = async () => {
        setSavingSeo(true);
        try {
            const res = await fetch("/api/admin/settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ seoSettings }),
            });

            if (res.ok) {
                toast({
                    title: "SEO Settings Saved",
                    description: "Google Analytics, AdSense, and verification settings have been updated. Note: Environment variables need to be set in your .env file for these to take effect.",
                });
            } else {
                throw new Error("Failed to save");
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to save SEO settings. Please try again.",
                variant: "destructive",
            });
        } finally {
            setSavingSeo(false);
        }
    };

    return (
        <div className="flex flex-col h-full space-y-8">
            <div className="flex-none">
                <h1 className="text-3xl font-bold">Settings</h1>
                <p className="text-muted-foreground">Manage admin preferences and AI configurations</p>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar space-y-8">
                <div className="grid gap-6">

                    {/* AI Model Configuration */}
                    <Card className="border-primary/20">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Bot className="h-5 w-5 text-primary" />
                                <CardTitle>AI Model Configuration</CardTitle>
                            </div>
                            <CardDescription>
                                Configure which AI models to use for different generation tasks.
                                Make sure corresponding API keys are set in your <code className="text-xs bg-muted px-1 py-0.5 rounded">.env</code> file.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {loading ? (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : (
                                <>
                                    {AI_TASKS.map(task => {
                                        const TaskIcon = task.icon;
                                        const currentProvider = aiSettings[task.id]?.provider || "openai";
                                        const currentModel = aiSettings[task.id]?.model || "";
                                        const providerData = AI_PROVIDERS.find(p => p.id === currentProvider);

                                        return (
                                            <div key={task.id} className="p-4 border rounded-lg space-y-4 hover:bg-muted/30 transition-colors">
                                                <div className="flex items-center gap-2">
                                                    <TaskIcon className="h-5 w-5 text-primary" />
                                                    <span className="font-medium">{task.label}</span>
                                                </div>
                                                <div className="grid md:grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label>Provider</Label>
                                                        <Select value={currentProvider} onValueChange={(v) => handleProviderChange(task.id, v)}>
                                                            <SelectTrigger>
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {AI_PROVIDERS.map(provider => (
                                                                    <SelectItem key={provider.id} value={provider.id}>
                                                                        {provider.name}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label>Model</Label>
                                                        <Select value={currentModel} onValueChange={(v) => handleModelChange(task.id, v)}>
                                                            <SelectTrigger>
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {providerData?.models.map(model => (
                                                                    <SelectItem key={model} value={model}>
                                                                        {model}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    Env: <code className="bg-muted px-1 rounded">{task.envProvider}</code> / <code className="bg-muted px-1 rounded">{task.envModel}</code>
                                                </div>
                                            </div>
                                        );
                                    })}

                                    <Button onClick={saveSettings} disabled={saving} className="w-full">
                                        {saving ? (
                                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                                        ) : (
                                            <><Save className="mr-2 h-4 w-4" /> Save AI Settings</>
                                        )}
                                    </Button>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {/* API Keys Status */}
                    <Card>
                        <CardHeader>
                            <CardTitle>API Keys Reference</CardTitle>
                            <CardDescription>
                                Add these keys to your <code className="text-xs bg-muted px-1 py-0.5 rounded">.env</code> file. See <code className="text-xs bg-muted px-1 py-0.5 rounded">.env.example</code> for format.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid md:grid-cols-2 gap-3">
                                {AI_PROVIDERS.map(provider => (
                                    <div key={provider.id} className="flex items-center justify-between p-3 border rounded-lg">
                                        <span className="font-medium">{provider.name}</span>
                                        <Badge variant="outline" className="text-xs">
                                            {provider.id.toUpperCase()}_API_KEY
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Profile Settings */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Profile Settings</CardTitle>
                            <CardDescription>Update your admin profile information</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Display Name</Label>
                                <Input id="name" placeholder="Admin Name" defaultValue="Administrator" />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input id="email" type="email" placeholder="admin@example.com" disabled />
                                <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                            </div>
                            <Button>Save Profile</Button>
                        </CardContent>
                    </Card>


                    {/* Admin User Management */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Admin User Management</CardTitle>
                            <CardDescription>Grant or revoke admin access to users</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <AdminManagement />
                        </CardContent>
                    </Card>

                    {/* System Configuration */}
                    <Card>
                        <CardHeader>
                            <CardTitle>System Configuration</CardTitle>
                            <CardDescription>Global system settings</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <div className="space-y-0.5">
                                    <div className="font-medium">Maintenance Mode</div>
                                    <div className="text-sm text-muted-foreground">Disable access for non-admin users</div>
                                </div>
                                <Button
                                    variant={systemSettings.maintenanceMode ? "destructive" : "outline"}
                                    onClick={() => toggleSystemSetting('maintenanceMode')}
                                >
                                    {systemSettings.maintenanceMode ? "Disable" : "Enable"}
                                </Button>
                            </div>
                            <div className="h-px bg-border my-4" />
                            <div className="flex items-center justify-between p-4 border rounded-lg">
                                <div className="space-y-0.5">
                                    <div className="font-medium">Public Registration</div>
                                    <div className="text-sm text-muted-foreground">Allow new users to sign up</div>
                                </div>
                                <Button
                                    variant={systemSettings.publicRegistration ? "default" : "outline"}
                                    onClick={() => toggleSystemSetting('publicRegistration')}
                                >
                                    {systemSettings.publicRegistration ? "Disable" : "Enable"}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* SEO & Analytics Settings */}
                    <Card className="border-green-500/20">
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <BarChart3 className="h-5 w-5 text-green-500" />
                                <CardTitle>SEO & Analytics Settings</CardTitle>
                            </div>
                            <CardDescription>
                                Configure Google Analytics, AdSense, and site verification codes.
                                These values should also be set as environment variables in your <code className="text-xs bg-muted px-1 py-0.5 rounded">.env</code> file.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Google Analytics */}
                            <div className="p-4 border rounded-lg space-y-3">
                                <div className="flex items-center gap-2">
                                    <BarChart3 className="h-4 w-4 text-orange-500" />
                                    <Label className="font-medium">Google Analytics</Label>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="ga-id" className="text-sm text-muted-foreground">Measurement ID (GA4)</Label>
                                    <Input
                                        id="ga-id"
                                        placeholder="G-XXXXXXXXXX"
                                        value={seoSettings.googleAnalyticsId}
                                        onChange={(e) => setSeoSettings(prev => ({ ...prev, googleAnalyticsId: e.target.value }))}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Env variable: <code className="bg-muted px-1 rounded">NEXT_PUBLIC_GA_MEASUREMENT_ID</code>
                                    </p>
                                </div>
                            </div>

                            {/* Google AdSense */}
                            <div className="p-4 border rounded-lg space-y-3">
                                <div className="flex items-center gap-2">
                                    <Code2 className="h-4 w-4 text-blue-500" />
                                    <Label className="font-medium">Google AdSense</Label>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="adsense-id" className="text-sm text-muted-foreground">AdSense Client ID</Label>
                                    <Input
                                        id="adsense-id"
                                        placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                                        value={seoSettings.adsenseClientId}
                                        onChange={(e) => setSeoSettings(prev => ({ ...prev, adsenseClientId: e.target.value }))}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Env variable: <code className="bg-muted px-1 rounded">NEXT_PUBLIC_ADSENSE_CLIENT_ID</code>
                                    </p>
                                </div>
                                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-md">
                                    <div className="flex items-start gap-2">
                                        <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5" />
                                        <div className="text-xs text-amber-600 dark:text-amber-400">
                                            <strong>AdSense Verification:</strong> After adding your Client ID, Google will automatically verify your site ownership when the script loads. Make sure to also add your site in the AdSense dashboard.
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Google Site Verification */}
                            <div className="p-4 border rounded-lg space-y-3">
                                <div className="flex items-center gap-2">
                                    <Globe className="h-4 w-4 text-green-500" />
                                    <Label className="font-medium">Google Search Console</Label>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="site-verification" className="text-sm text-muted-foreground">Site Verification Code</Label>
                                    <Input
                                        id="site-verification"
                                        placeholder="Enter verification code from Google Search Console"
                                        value={seoSettings.googleSiteVerification}
                                        onChange={(e) => setSeoSettings(prev => ({ ...prev, googleSiteVerification: e.target.value }))}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Env variable: <code className="bg-muted px-1 rounded">NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION</code>
                                    </p>
                                </div>
                            </div>

                            <Button onClick={saveSeoSettings} disabled={savingSeo} className="w-full">
                                {savingSeo ? (
                                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                                ) : (
                                    <><Save className="mr-2 h-4 w-4" /> Save SEO Settings</>
                                )}
                            </Button>

                            {/* Environment Variables Reference */}
                            <div className="p-4 bg-muted/50 rounded-lg">
                                <h4 className="font-medium mb-2 text-sm">Environment Variables (.env)</h4>
                                <pre className="text-xs text-muted-foreground overflow-x-auto">
                                    {`# Google Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX

# Google AdSense
NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX

# Google Site Verification
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=your-verification-code`}
                                </pre>
                            </div>
                        </CardContent>
                    </Card>

                    <RedirectManager />
                </div>

            </div>
        </div>
    );
}
