import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";

// Initialize Redis (fallback to memory if not configured)
let redis: Redis | null = null;

try {
    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
        redis = new Redis({
            url: process.env.UPSTASH_REDIS_REST_URL,
            token: process.env.UPSTASH_REDIS_REST_TOKEN,
        });
    }
} catch (error) {
    console.warn("Redis not configured, using in-memory rate limiting");
}

// In-memory fallback for development
const memoryStore = new Map<string, { count: number; resetTime: number }>();

// Rate limit configurations for different endpoints
export const rateLimitConfigs = {
    // Authentication endpoints - strict limits
    auth: {
        maxRequests: 5,
        windowMs: 60 * 1000, // 1 minute
        identifier: "auth",
    },
    // AI Generation endpoints - moderate limits (expensive operations)
    aiGeneration: {
        maxRequests: 10,
        windowMs: 60 * 1000, // 1 minute
        identifier: "ai",
    },
    // Standard API endpoints
    api: {
        maxRequests: 100,
        windowMs: 60 * 1000, // 1 minute
        identifier: "api",
    },
    // Admin endpoints
    admin: {
        maxRequests: 50,
        windowMs: 60 * 1000, // 1 minute
        identifier: "admin",
    },
};

// Create rate limiter instances
const createRateLimiter = (config: typeof rateLimitConfigs.auth) => {
    if (redis) {
        return new Ratelimit({
            redis,
            limiter: Ratelimit.slidingWindow(config.maxRequests, `${config.windowMs}ms`),
            analytics: true,
            prefix: `ratelimit:${config.identifier}`,
        });
    }
    return null;
};

// Rate limiters
export const authRateLimiter = createRateLimiter(rateLimitConfigs.auth);
export const aiRateLimiter = createRateLimiter(rateLimitConfigs.aiGeneration);
export const apiRateLimiter = createRateLimiter(rateLimitConfigs.api);
export const adminRateLimiter = createRateLimiter(rateLimitConfigs.admin);

// Get client IP address
export function getClientIp(request: NextRequest): string {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");

    if (forwardedFor) {
        return forwardedFor.split(",")[0].trim();
    }

    if (realIp) {
        return realIp;
    }

    return "127.0.0.1";
}

// In-memory rate limit check (fallback)
function checkMemoryRateLimit(
    ip: string,
    config: typeof rateLimitConfigs.auth
): { success: boolean; remaining: number; reset: number } {
    const key = `${config.identifier}:${ip}`;
    const now = Date.now();
    const record = memoryStore.get(key);

    if (!record || now > record.resetTime) {
        memoryStore.set(key, { count: 1, resetTime: now + config.windowMs });
        return { success: true, remaining: config.maxRequests - 1, reset: now + config.windowMs };
    }

    if (record.count >= config.maxRequests) {
        return { success: false, remaining: 0, reset: record.resetTime };
    }

    record.count++;
    return { success: true, remaining: config.maxRequests - record.count, reset: record.resetTime };
}

// Main rate limit check function
export async function checkRateLimit(
    request: NextRequest,
    type: "auth" | "aiGeneration" | "api" | "admin" = "api"
): Promise<{ success: boolean; remaining: number; reset: number; error?: NextResponse }> {
    const ip = getClientIp(request);
    const config = rateLimitConfigs[type];

    let rateLimiter: Ratelimit | null = null;
    switch (type) {
        case "auth":
            rateLimiter = authRateLimiter;
            break;
        case "aiGeneration":
            rateLimiter = aiRateLimiter;
            break;
        case "admin":
            rateLimiter = adminRateLimiter;
            break;
        default:
            rateLimiter = apiRateLimiter;
    }

    try {
        if (rateLimiter) {
            const result = await rateLimiter.limit(ip);

            if (!result.success) {
                return {
                    success: false,
                    remaining: result.remaining,
                    reset: result.reset,
                    error: NextResponse.json(
                        {
                            error: "Too many requests",
                            message: `Rate limit exceeded. Please try again in ${Math.ceil((result.reset - Date.now()) / 1000)} seconds.`,
                            retryAfter: Math.ceil((result.reset - Date.now()) / 1000)
                        },
                        {
                            status: 429,
                            headers: {
                                "X-RateLimit-Limit": config.maxRequests.toString(),
                                "X-RateLimit-Remaining": result.remaining.toString(),
                                "X-RateLimit-Reset": result.reset.toString(),
                                "Retry-After": Math.ceil((result.reset - Date.now()) / 1000).toString(),
                            }
                        }
                    ),
                };
            }

            return { success: true, remaining: result.remaining, reset: result.reset };
        } else {
            // Fallback to memory-based rate limiting
            const result = checkMemoryRateLimit(ip, config);

            if (!result.success) {
                return {
                    success: false,
                    remaining: result.remaining,
                    reset: result.reset,
                    error: NextResponse.json(
                        {
                            error: "Too many requests",
                            message: `Rate limit exceeded. Please try again later.`,
                        },
                        { status: 429 }
                    ),
                };
            }

            return result;
        }
    } catch (error) {
        console.error("Rate limit check error:", error);
        // On error, allow the request (fail open for availability)
        return { success: true, remaining: config.maxRequests, reset: Date.now() + config.windowMs };
    }
}

// Utility function for easy use in API routes
export async function withRateLimit(
    request: NextRequest,
    type: "auth" | "aiGeneration" | "api" | "admin" = "api"
): Promise<NextResponse | null> {
    const result = await checkRateLimit(request, type);
    if (!result.success && result.error) {
        return result.error;
    }
    return null;
}
