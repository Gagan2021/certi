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
} from "lucide-react";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/certifications", label: "Certifications", icon: BookOpen },
  { href: "/admin/topics", label: "Topics", icon: FileText },
  { href: "/admin/topics/generate", label: "AI Topic Generator", icon: Wand2 },
  { href: "/admin/concepts", label: "Concepts", icon: Tag },
  { href: "/admin/questions", label: "Questions", icon: HelpCircle },
  { href: "/admin/mock-tests/list", label: "All Mock Tests", icon: Zap },
  { href: "/admin/mock-tests", label: "Mock Generator", icon: Sparkles },
  { href: "/admin/ai-generate", label: "AI Generate", icon: Wand2 },
  { href: "/admin/ai-blog-generator", label: "AI Blog Generator", icon: PenTool },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 border-r bg-card h-full overflow-y-auto no-scrollbar">
      <div className="p-6">
        <h2 className="text-xl font-bold">Admin Panel</h2>
      </div>
      <nav className="px-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

