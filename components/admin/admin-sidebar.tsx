"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Tag,
  HelpCircle,
  Sparkles,
  Settings,
  PenTool,
  Zap,
  Wand2,
  CheckCircle2,
  Upload,
  Eye,
  Newspaper,
} from "lucide-react";

const navGroups = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Content Management",
    items: [
      { href: "/admin/certifications", label: "Certifications", icon: BookOpen },
      { href: "/admin/topics", label: "Topics", icon: FileText },
      { href: "/admin/concepts", label: "Concepts", icon: Tag },
      { href: "/admin/questions", label: "Add Questions", icon: HelpCircle },
      { href: "/admin/questions/view", label: "View Questions", icon: Eye },
      { href: "/admin/questions/bulk-import", label: "Bulk Import", icon: Upload },
      { href: "/admin/blogs", label: "Blog Posts", icon: Newspaper },
    ],
  },
  {
    title: "AI Generation",
    items: [
      { href: "/admin/ai-generate", label: "Question Generator", icon: Wand2 },
      { href: "/admin/ai-blog-generator", label: "Blog Generator", icon: PenTool },
      { href: "/admin/topics/generate", label: "Topic Generator", icon: Sparkles },
    ],
  },
  {
    title: "Learning Engine",
    items: [
      { href: "/admin/mock-tests/list", label: "All Mock Tests", icon: Zap },
      { href: "/admin/mock-tests", label: "Create Mock Test", icon: Sparkles },
      { href: "/admin/verify-answers", label: "Verify Answers", icon: CheckCircle2 },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-72 border-r bg-white h-full flex flex-col shadow-sm">
      <div className="p-6 border-b">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow-md">
            AH
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Admin Hub
          </h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-8 no-scrollbar">
        {navGroups.map((group, idx) => (
          <div key={idx} className="space-y-2">
            <h3 className="px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {group.title}
            </h3>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group text-sm font-medium",
                      isActive
                        ? "bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-100"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 transition-colors", isActive ? "text-blue-600" : "text-slate-500 group-hover:text-slate-900")} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t bg-slate-50/50">
        <div className="flex items-center gap-3 px-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500" />
          <div className="text-sm">
            <p className="font-medium text-slate-900">Administrator</p>
            <p className="text-xs text-slate-500">Super User</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
