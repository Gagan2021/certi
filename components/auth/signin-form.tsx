"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Github, Mail } from "lucide-react";

export function SignInForm() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Admin Sign In</CardTitle>
        <CardDescription>Sign in to access the admin panel</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button
          className="w-full"
          variant="outline"
          onClick={() => signIn("github", { callbackUrl: "/admin" })}
        >
          <Github className="mr-2 h-4 w-4" />
          Sign in with GitHub
        </Button>
        <Button
          className="w-full"
          variant="outline"
          onClick={() => signIn("google", { callbackUrl: "/admin" })}
        >
          <Mail className="mr-2 h-4 w-4" />
          Sign in with Google
        </Button>
      </CardContent>
    </Card>
  );
}

