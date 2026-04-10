import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Security headers
const securityHeaders = {
  "X-XSS-Protection": "1; mode=block",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

// Check for suspicious patterns
function isSuspiciousRequest(pathname: string, search: string): boolean {
  const suspiciousPatterns = [
    /(\%27)|(\')|(\%23)|(#)/i, // SQL injection (removed -- as it's common in slugs)
    /<script/gi, // XSS
    /javascript:/gi,
    /\.\./, // Path traversal
    /\.env/i,
    /\.git/i,
    /wp-admin/i,
    /phpmyadmin/i,
  ];

  const fullPath = pathname + search;
  
  // Check for SQL comment injection specifically in query params, not in pathname
  // Allow -- in pathname (common in slugs) but block in query strings
  if (search && /(\-\-)/i.test(search)) {
    return true;
  }
  
  return suspiciousPatterns.some(pattern => pattern.test(fullPath));
}

export default withAuth(
  function middleware(req) {
    const { pathname, search } = req.nextUrl;

    // Block suspicious requests
    if (isSuspiciousRequest(pathname, search)) {
      console.warn(`[SECURITY] Blocked: ${pathname} from ${req.headers.get("x-forwarded-for") || "unknown"}`);
      return new NextResponse("Forbidden", { status: 403 });
    }

    // Create response with security headers
    const response = NextResponse.next();

    // Apply security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    // Pass pathname to server components
    response.headers.set("x-middleware-pathname", pathname);
    response.headers.set("x-middleware-search", search);



    // Add HSTS in production
    if (process.env.NODE_ENV === "production") {
      response.headers.set(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains; preload"
      );
    }

    return response;
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // For Database sessions, middleware cannot easily verify the token.
        // We rely on page-level requireAuth() for protected routes.
        // This allows the request through, and the actual pages will check auth.
        return true;
      },
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    // Apply security headers and suspicious request blocking to all routes
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
