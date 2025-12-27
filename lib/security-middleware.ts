import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Security Headers Configuration
const securityHeaders = {
    // Prevent XSS attacks
    "X-XSS-Protection": "1; mode=block",

    // Prevent clickjacking
    "X-Frame-Options": "DENY",

    // Prevent MIME type sniffing
    "X-Content-Type-Options": "nosniff",

    // Referrer policy
    "Referrer-Policy": "strict-origin-when-cross-origin",

    // Permissions policy (formerly Feature-Policy)
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",

    // Content Security Policy
    "Content-Security-Policy": [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "img-src 'self' data: blob: https: http:",
        "font-src 'self' https://fonts.gstatic.com data:",
        "connect-src 'self' https://accounts.google.com https://apis.google.com https://api.openai.com https://api.anthropic.com",
        "frame-src 'self' https://accounts.google.com",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ].join("; "),
};

// HSTS Header (only in production with HTTPS)
const hstsHeader = {
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

// Protected routes that require authentication
const protectedRoutes = [
    "/dashboard",
    "/profile",
    "/practice",
    "/mock-tests",
    "/analytics",
];

// Admin routes that require admin access
const adminRoutes = ["/admin"];

// Rate limited routes (handled separately)
const rateLimitedAuthRoutes = [
    "/api/auth/signin",
    "/api/auth/callback",
    "/api/auth/forgot-password",
    "/api/auth/reset-password",
];

const rateLimitedAIRoutes = [
    "/api/mock-tests/generate-ai",
    "/api/questions/generate",
    "/api/topics/generate",
    "/api/blogs/generate",
];

export function securityMiddleware(request: NextRequest): NextResponse | null {
    const { pathname } = request.nextUrl;

    // Add security headers to all responses
    const response = NextResponse.next();

    // Apply security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
    });

    // Add HSTS header in production
    if (process.env.NODE_ENV === "production") {
        Object.entries(hstsHeader).forEach(([key, value]) => {
            response.headers.set(key, value);
        });
    }

    // Block suspicious requests
    if (isSuspiciousRequest(request)) {
        console.warn(`[SECURITY] Blocked suspicious request: ${pathname} from ${getClientIp(request)}`);
        return new NextResponse("Forbidden", { status: 403 });
    }

    return response;
}

// Check for suspicious request patterns
function isSuspiciousRequest(request: NextRequest): boolean {
    const { pathname, search } = request.nextUrl;
    const userAgent = request.headers.get("user-agent") || "";

    // Block requests with SQL injection patterns in URL
    const sqlInjectionPatterns = [
        /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
        /(\%3D)|(=)[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/i,
        /\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/i,
        /((\%27)|(\'))union/i,
    ];

    for (const pattern of sqlInjectionPatterns) {
        if (pattern.test(pathname + search)) {
            return true;
        }
    }

    // Block requests with XSS patterns in URL
    const xssPatterns = [
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
        /<iframe/gi,
    ];

    for (const pattern of xssPatterns) {
        if (pattern.test(pathname + search)) {
            return true;
        }
    }

    // Block known malicious user agents
    const maliciousAgents = [
        /sqlmap/i,
        /nikto/i,
        /nmap/i,
        /masscan/i,
        /python-requests/i, // Block if not expected
    ];

    // Only block in production to allow development tools
    if (process.env.NODE_ENV === "production") {
        for (const pattern of maliciousAgents) {
            if (pattern.test(userAgent)) {
                return true;
            }
        }
    }

    // Block path traversal attempts
    if (pathname.includes("..") || pathname.includes("%2e%2e")) {
        return true;
    }

    // Block access to sensitive files
    const sensitiveFiles = [
        ".env",
        ".git",
        "wp-admin",
        "wp-login",
        "phpmyadmin",
        "admin.php",
        ".htaccess",
        "web.config",
    ];

    for (const file of sensitiveFiles) {
        if (pathname.toLowerCase().includes(file)) {
            return true;
        }
    }

    return false;
}

// Get client IP
function getClientIp(request: NextRequest): string {
    const forwardedFor = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");

    if (forwardedFor) {
        return forwardedFor.split(",")[0].trim();
    }

    if (realIp) {
        return realIp;
    }

    return "unknown";
}

// Export route configurations for use in main middleware
export const routeConfig = {
    protectedRoutes,
    adminRoutes,
    rateLimitedAuthRoutes,
    rateLimitedAIRoutes,
};
