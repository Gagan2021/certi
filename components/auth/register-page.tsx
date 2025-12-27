"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Github, Mail, ArrowRight } from "lucide-react";
import Link from "next/link";

export function RegisterPage() {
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
            <CardTitle>Create Account</CardTitle>
            <CardDescription>
              Sign up to start practicing and track your progress
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* OAuth Buttons */}
            <div className="space-y-3">
              <Button
                className="w-full"
                onClick={() => handleOAuthSignIn("google")}
              >
                <Mail className="mr-2 h-4 w-4" />
                Sign up with Google
              </Button>
              <Button
                className="w-full"
                variant="outline"
                onClick={() => handleOAuthSignIn("github")}
              >
                <Github className="mr-2 h-4 w-4" />
                Sign up with GitHub
              </Button>
            </div>

            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
              <p className="text-sm text-blue-900">
                <strong>Note:</strong> We use OAuth for secure authentication. 
                Your account will be created automatically when you sign in for the first time.
              </p>
            </div>

            <div className="text-center text-sm">
              <span className="text-muted-foreground">Already have an account? </span>
              <Link href="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

