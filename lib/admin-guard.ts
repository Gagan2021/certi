import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export interface AdminSession {
    user: {
        id: string;
        email: string;
        name?: string | null;
    };
    adminUser: {
        id: string;
        email: string;
        name: string | null;
        role: string;
    };
}

/**
 * Centralized admin authorization guard
 * Use this in all admin API routes for consistent security
 */
export async function requireAdminAuth(): Promise<
    | { success: true; session: AdminSession }
    | { success: false; error: NextResponse }
> {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.email) {
            return {
                success: false,
                error: NextResponse.json(
                    { error: "Unauthorized", message: "Authentication required" },
                    { status: 401 }
                ),
            };
        }

        const adminUser = await prisma.adminUser.findUnique({
            where: { email: session.user.email },
        });

        if (!adminUser) {
            // Log unauthorized admin access attempt
            console.warn(`[SECURITY] Unauthorized admin access attempt by: ${session.user.email}`);

            return {
                success: false,
                error: NextResponse.json(
                    { error: "Forbidden", message: "Admin access required" },
                    { status: 403 }
                ),
            };
        }

        return {
            success: true,
            session: {
                user: {
                    id: session.user.id,
                    email: session.user.email,
                    name: session.user.name,
                },
                adminUser: {
                    id: adminUser.id,
                    email: adminUser.email,
                    name: adminUser.name,
                    role: adminUser.role || "admin",
                },
            },
        };
    } catch (error) {
        console.error("[SECURITY] Admin auth check error:", error);
        return {
            success: false,
            error: NextResponse.json(
                { error: "Internal Server Error" },
                { status: 500 }
            ),
        };
    }
}

/**
 * Check if user has specific admin role
 */
export async function requireAdminRole(
    requiredRole: "admin" | "superadmin"
): Promise<
    | { success: true; session: AdminSession }
    | { success: false; error: NextResponse }
> {
    const authResult = await requireAdminAuth();

    if (!authResult.success) {
        return authResult;
    }

    const { session } = authResult;

    // Role hierarchy: superadmin > admin
    if (requiredRole === "superadmin" && session.adminUser.role !== "superadmin") {
        console.warn(`[SECURITY] Insufficient admin role. Required: ${requiredRole}, Has: ${session.adminUser.role}`);

        return {
            success: false,
            error: NextResponse.json(
                { error: "Forbidden", message: "Superadmin access required" },
                { status: 403 }
            ),
        };
    }

    return { success: true, session };
}

/**
 * Log security events for auditing
 */
export async function logSecurityEvent(
    eventType: "LOGIN" | "LOGOUT" | "FAILED_LOGIN" | "ADMIN_ACCESS" | "PERMISSION_DENIED" | "RATE_LIMIT" | "SUSPICIOUS_ACTIVITY",
    userId: string | null,
    details: Record<string, any>
): Promise<void> {
    try {
        const logEntry = {
            timestamp: new Date().toISOString(),
            eventType,
            userId,
            ...details,
        };

        // In production, send to a proper logging service (e.g., Sentry, LogRocket, CloudWatch)
        if (process.env.NODE_ENV === "production") {
            // TODO: Implement production logging service
            console.log("[SECURITY_AUDIT]", JSON.stringify(logEntry));
        } else {
            console.log("[SECURITY_AUDIT]", logEntry);
        }

        // Optionally store in database for audit trail
        // await prisma.auditLog.create({ data: logEntry });
    } catch (error) {
        console.error("[SECURITY] Failed to log security event:", error);
    }
}
