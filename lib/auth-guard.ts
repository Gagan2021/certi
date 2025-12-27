import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

/**
 * Server-side auth guard
 * Redirects to login if user is not authenticated
 */
export async function requireAuth(callbackUrl?: string) {
  const session = await getServerSession(authOptions);

  if (!session) {
    const url = callbackUrl || "/login";
    redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl || "/")}`);
  }

  return session;
}

/**
 * Get current session (non-blocking)
 */
export async function getSession() {
  return await getServerSession(authOptions);
}

