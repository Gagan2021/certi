"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { BookOpen, Trophy, BarChart3, User, LogOut, Menu } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Navbar() {
  const { data: session, status } = useSession();

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center space-x-2">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold">CertPlatform</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center space-x-6">
          <Link href="/" className="text-sm font-medium hover:text-primary transition-colors">
            Home
          </Link>
          <Link href="/blogs" className="text-sm font-medium hover:text-primary transition-colors">
            Blogs
          </Link>
          <Link href="/certifications" className="text-sm font-medium hover:text-primary transition-colors">
            Certifications
          </Link>
          <Link href="/mock-tests" className="text-sm font-medium hover:text-primary transition-colors">
            Mock Tests
          </Link>

          {session?.user && (
            <>
              <Link href="/dashboard" className="text-sm font-medium hover:text-primary transition-colors">
                Dashboard
              </Link>
              <Link href="/analytics" className="text-sm font-medium hover:text-primary transition-colors">
                <BarChart3 className="h-4 w-4 inline mr-1" />
                Analytics
              </Link>
            </>
          )}

          <Link href="/contact" className="text-sm font-medium hover:text-primary transition-colors">
            Contact
          </Link>
          <Link href="/about" className="text-sm font-medium hover:text-primary transition-colors">
            About
          </Link>
        </div>

        <div className="flex items-center space-x-4">


          {status === "loading" ? (
            <div className="h-8 w-8 animate-pulse bg-muted rounded" />
          ) : session?.user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm">
                  <User className="h-4 w-4 mr-2" />
                  {session.user.name || session.user.email}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">Dashboard</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/profile">Profile</Link>
                </DropdownMenuItem>
                {session.user.role === "ADMIN" && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">Admin Panel</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/" })}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">
                  <User className="h-4 w-4 mr-2" />
                  Sign In
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Scrollable Nav Strip */}
      <div className="md:hidden flex w-full overflow-x-auto border-t bg-background/95 backdrop-blur py-2 px-4 gap-3 no-scrollbar items-center">
        {session?.user && (
          <>
            <MobileNavLink href="/dashboard" label="Dashboard" />
            <div className="h-4 w-[1px] bg-border shrink-0"></div>
          </>
        )}
        <MobileNavLink href="/certifications" label="Certifications" />
        <MobileNavLink href="/mock-tests" label="Mock Tests" />
        {session?.user && <MobileNavLink href="/analytics" label="Analytics" />}
        <MobileNavLink href="/blogs" label="Blogs" />
        <MobileNavLink href="/about" label="About" />
      </div>
    </nav>
  );
}

function MobileNavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="text-sm font-medium whitespace-nowrap px-3 py-1.5 rounded-full bg-muted/50 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all border border-transparent hover:border-primary/20"
    >
      {label}
    </Link>
  )
}

