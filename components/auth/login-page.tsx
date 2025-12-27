"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Github, Mail, ArrowRight } from "lucide-react";
import Link from "next/link";

export function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [userExists, setUserExists] = useState<boolean | null>(null);

  const handleEmailCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChecking(true);

    try {
      const response = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      setUserExists(data.exists);
    } catch (error) {
      console.error("Error checking user:", error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleOAuthSignIn = async (provider: "google" | "github") => {
    try {
      await signIn(provider, { 
        callbackUrl: "/",
        redirect: true,
      });
    } catch (error) {
      console.error("Sign in error:", error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>
              Sign in to your account to continue practicing
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* OAuth Buttons */}
            <div className="space-y-3">
              <Button
                className="w-full"
                variant="outline"
                onClick={() => handleOAuthSignIn("google")}
              >
                <Mail className="mr-2 h-4 w-4" />
                Continue with Google
              </Button>
              <Button
                className="w-full"
                variant="outline"
                onClick={() => handleOAuthSignIn("github")}
              >
                <Github className="mr-2 h-4 w-4" />
                Continue with GitHub
              </Button>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            {/* Email Check Form */}
            <form onSubmit={handleEmailCheck} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setUserExists(null);
                  }}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isChecking}>
                {isChecking ? "Checking..." : "Continue"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>

            {/* Show result */}
            {userExists !== null && (
              <div className="p-4 rounded-lg bg-muted">
                {userExists ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Account found!</p>
                    <p className="text-sm text-muted-foreground">
                      Please sign in using Google or GitHub with this email.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">No account found</p>
                    <p className="text-sm text-muted-foreground">
                      Create a new account by signing in with Google or GitHub.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-2"
                      asChild
                    >
                      <Link href="/register">Go to Register</Link>
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="text-center text-sm">
              <span className="text-muted-foreground">Don't have an account? </span>
              <Link href="/register" className="text-primary hover:underline">
                Sign up
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

