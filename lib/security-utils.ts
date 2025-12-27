import { prisma } from "@/lib/prisma";

// Account lockout configuration
const LOCKOUT_CONFIG = {
    maxFailedAttempts: 5,
    lockoutDurationMs: 15 * 60 * 1000, // 15 minutes
    trackingWindowMs: 60 * 60 * 1000, // 1 hour window for tracking attempts
};

// In-memory store for failed attempts (use Redis in production)
const failedAttempts = new Map<string, { count: number; lastAttempt: Date; lockedUntil?: Date }>();

/**
 * Record a failed login attempt
 */
export async function recordFailedLogin(email: string): Promise<boolean> {
    const key = email.toLowerCase();
    const now = new Date();
    const record = failedAttempts.get(key);

    if (!record) {
        failedAttempts.set(key, { count: 1, lastAttempt: now });
        return false;
    }

    // Check if tracking window has expired
    if (now.getTime() - record.lastAttempt.getTime() > LOCKOUT_CONFIG.trackingWindowMs) {
        failedAttempts.set(key, { count: 1, lastAttempt: now });
        return false;
    }

    // Increment failed attempts
    record.count++;
    record.lastAttempt = now;

    // Check if account should be locked
    if (record.count >= LOCKOUT_CONFIG.maxFailedAttempts) {
        record.lockedUntil = new Date(now.getTime() + LOCKOUT_CONFIG.lockoutDurationMs);
        console.warn(`[SECURITY] Account locked due to failed attempts: ${email}`);
        return true;
    }

    return false;
}

/**
 * Check if an account is locked
 */
export function isAccountLocked(email: string): { locked: boolean; remainingTime?: number } {
    const key = email.toLowerCase();
    const record = failedAttempts.get(key);

    if (!record || !record.lockedUntil) {
        return { locked: false };
    }

    const now = new Date();
    if (now >= record.lockedUntil) {
        // Lockout expired, clear the record
        failedAttempts.delete(key);
        return { locked: false };
    }

    return {
        locked: true,
        remainingTime: Math.ceil((record.lockedUntil.getTime() - now.getTime()) / 1000),
    };
}

/**
 * Reset failed attempts after successful login
 */
export function resetFailedAttempts(email: string): void {
    const key = email.toLowerCase();
    failedAttempts.delete(key);
}

/**
 * Get remaining attempts before lockout
 */
export function getRemainingAttempts(email: string): number {
    const key = email.toLowerCase();
    const record = failedAttempts.get(key);

    if (!record) {
        return LOCKOUT_CONFIG.maxFailedAttempts;
    }

    return Math.max(0, LOCKOUT_CONFIG.maxFailedAttempts - record.count);
}

// =============================================
// INPUT SANITIZATION
// =============================================

/**
 * Sanitize string input to prevent XSS and injection attacks
 */
export function sanitizeString(input: string): string {
    if (typeof input !== "string") return "";

    return input
        .trim()
        .replace(/[<>]/g, "") // Remove angle brackets
        .replace(/javascript:/gi, "") // Remove javascript: protocol
        .replace(/on\w+=/gi, "") // Remove event handlers
        .replace(/data:/gi, "") // Remove data: URLs
        .slice(0, 10000); // Limit length
}

/**
 * Sanitize HTML content (for rich text fields)
 */
export function sanitizeHtml(input: string): string {
    if (typeof input !== "string") return "";

    // Allow basic formatting but remove dangerous elements
    return input
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
        .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
        .replace(/<embed\b[^<]*>/gi, "")
        .replace(/on\w+\s*=/gi, "")
        .replace(/javascript:/gi, "")
        .replace(/data:text\/html/gi, "");
}

/**
 * Sanitize filename for file uploads
 */
export function sanitizeFilename(filename: string): string {
    if (typeof filename !== "string") return "file";

    return filename
        .replace(/[^a-zA-Z0-9._-]/g, "_") // Only allow safe characters
        .replace(/\.{2,}/g, ".") // Remove consecutive dots
        .slice(0, 255); // Limit length
}

/**
 * Validate and sanitize email
 */
export function sanitizeEmail(email: string): string | null {
    if (typeof email !== "string") return null;

    const sanitized = email.toLowerCase().trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    return emailRegex.test(sanitized) ? sanitized : null;
}

/**
 * Validate and sanitize URL
 */
export function sanitizeUrl(url: string): string | null {
    if (typeof url !== "string") return null;

    try {
        const parsed = new URL(url);

        // Only allow http and https protocols
        if (!["http:", "https:"].includes(parsed.protocol)) {
            return null;
        }

        return parsed.toString();
    } catch {
        return null;
    }
}

/**
 * Sanitize object keys and values recursively
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
    const sanitized: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
        const sanitizedKey = sanitizeString(key);

        if (typeof value === "string") {
            sanitized[sanitizedKey] = sanitizeString(value);
        } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
            sanitized[sanitizedKey] = sanitizeObject(value);
        } else if (Array.isArray(value)) {
            sanitized[sanitizedKey] = value.map((item) =>
                typeof item === "string" ? sanitizeString(item) : item
            );
        } else {
            sanitized[sanitizedKey] = value;
        }
    }

    return sanitized as T;
}
