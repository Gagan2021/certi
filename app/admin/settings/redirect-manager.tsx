"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Trash, Plus, ArrowRight, Link as LinkIcon } from "lucide-react";

export function RedirectManager() {
    const { toast } = useToast();
    const [rules, setRules] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [newRule, setNewRule] = useState({ sourcePath: "", destinationUrl: "" });
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        fetchRules();
    }, []);

    const fetchRules = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/redirects", {
                cache: "no-store",
                headers: {
                    "Pragma": "no-cache",
                    "Cache-Control": "no-cache, no-store, must-revalidate"
                }
            });
            if (res.ok) setRules(await res.json());
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const addRule = async () => {
        if (!newRule.sourcePath || !newRule.destinationUrl) return;
        setAdding(true);
        try {
            const res = await fetch("/api/admin/redirects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newRule),
            });
            if (res.ok) {
                toast({ title: "Redirect Created" });
                setNewRule({ sourcePath: "", destinationUrl: "" });
                fetchRules();
            } else {
                toast({ title: "Error", description: "Failed to create redirect", variant: "destructive" });
            }
        } catch (e) {
            toast({ title: "Error", description: "Failed to create redirect", variant: "destructive" });
        } finally {
            setAdding(false);
        }
    };

    const deleteRule = async (id: string) => {
        if (!confirm("Delete this redirect?")) return;
        try {
            const res = await fetch(`/api/admin/redirects?id=${id}`, { method: "DELETE" });
            if (res.ok) {
                toast({ title: "Deleted" });
                setRules(rules.filter((r: any) => r.id !== id));
            }
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <Card className="border-purple-500/20">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <LinkIcon className="h-5 w-5 text-purple-500" />
                    <CardTitle>Temporary URL Redirects</CardTitle>
                </div>
                <CardDescription>
                    Redirect internal paths to external URLs temporarily. Useful for maintenance or testing.
                    Query parameters from Google/Referrers are preserved.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex gap-2 items-end">
                    <div className="grid gap-2 flex-1">
                        <Label>Source Path</Label>
                        <Input
                            placeholder="/example-page"
                            value={newRule.sourcePath}
                            onChange={e => setNewRule({ ...newRule, sourcePath: e.target.value })}
                        />
                    </div>
                    <ArrowRight className="mb-3 text-muted-foreground" />
                    <div className="grid gap-2 flex-1">
                        <Label>Destination URL</Label>
                        <Input
                            placeholder="https://backup-site.com/offer"
                            value={newRule.destinationUrl}
                            onChange={e => setNewRule({ ...newRule, destinationUrl: e.target.value })}
                        />
                    </div>
                    <Button onClick={addRule} disabled={adding}>
                        {adding ? <Loader2 className="animate-spin" /> : <Plus className="h-4 w-4" />}
                    </Button>
                </div>

                <div className="space-y-2">
                    {loading ? <div className="flex justify-center p-4"><Loader2 className="animate-spin text-muted-foreground" /></div> : rules.map((rule: any) => (
                        <div key={rule.id} className="flex items-center justify-between p-3 border rounded-md">
                            <div className="flex items-center gap-2 overflow-hidden flex-1">
                                <code className="bg-muted px-1 rounded text-sm flex-shrink-0">{rule.sourcePath}</code>
                                <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-sm truncate text-purple-600 block max-w-[200px] md:max-w-[300px]">{rule.destinationUrl}</span>
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => deleteRule(rule.id)}>
                                <Trash className="h-4 w-4 text-destructive" />
                            </Button>
                        </div>
                    ))}
                    {!loading && rules.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">No active redirects</p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
