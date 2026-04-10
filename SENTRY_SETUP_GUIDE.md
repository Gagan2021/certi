# Sentry Error Tracking & Monitoring Setup Guide

**Date:** April 10, 2026  
**Status:** ✅ CONFIGURED

---

## Overview

Sentry has been integrated into the application for comprehensive error tracking, performance monitoring, and session replay. This replaces console logs in production with a professional monitoring solution.

---

## 🎯 Features Implemented

### 1. Error Tracking
- ✅ Automatic error capture on client and server
- ✅ Stack traces with source maps
- ✅ Error grouping and deduplication
- ✅ User context tracking

### 2. Performance Monitoring
- ✅ Transaction tracing
- ✅ API endpoint monitoring
- ✅ Database query tracking
- ✅ Custom performance metrics

### 3. Session Replay
- ✅ Video-like replay of user sessions with errors
- ✅ Privacy controls (mask sensitive data)
- ✅ 100% of error sessions captured
- ✅ 10% of all sessions sampled

### 4. Security & Privacy
- ✅ Sensitive data filtering (passwords, tokens, API keys)
- ✅ PII masking in replays
- ✅ Development mode filtering (no events sent in dev)
- ✅ Secure header redaction

---

## 📦 Files Created/Modified

### New Files:
1. `sentry.client.config.ts` - Client-side Sentry configuration
2. `sentry.server.config.ts` - Server-side Sentry configuration
3. `sentry.edge.config.ts` - Edge runtime Sentry configuration
4. `instrumentation.ts` - Next.js instrumentation hook
5. `lib/logger.ts` - Centralized logging utility
6. `SENTRY_SETUP_GUIDE.md` - This documentation

### Modified Files:
1. `next.config.js` - Added Sentry webpack plugin
2. `.env.example` - Added Sentry DSN configuration

---

## 🚀 Setup Instructions

### Step 1: Create Sentry Account

1. Go to [https://sentry.io/](https://sentry.io/)
2. Sign up for a free account (generous free tier)
3. Create a new project:
   - Platform: **Next.js**
   - Project name: **CertiPrep** (or your app name)

### Step 2: Get Your DSN

1. After creating the project, you'll see your DSN
2. It looks like: `https://xxxxx@o000000.ingest.sentry.io/0000000`
3. Copy this DSN

### Step 3: Configure Environment Variables

Add to your `.env` file:

```bash
# Sentry Configuration
NEXT_PUBLIC_SENTRY_DSN="https://xxxxx@o000000.ingest.sentry.io/0000000"

# Optional: For source map uploads (production only)
SENTRY_ORG="your-org-slug"
SENTRY_PROJECT="your-project-slug"
SENTRY_AUTH_TOKEN="your-auth-token"
```

### Step 4: Restart Development Server

```bash
npm run dev
```

---

## 📝 Usage Guide

### Using the Logger Utility

Instead of `console.log`, use the centralized logger:

```typescript
import { logger } from "@/lib/logger";

// Info logging
logger.info("User logged in", { userId: "123", email: "user@example.com" });

// Warning logging
logger.warn("Rate limit approaching", { userId: "123", requests: 95 });

// Error logging
try {
  // Some operation
} catch (error) {
  logger.error("Failed to process payment", error, {
    userId: "123",
    amount: 99.99,
  });
}

// Debug logging (only in development)
logger.debug("Processing request", { data: requestData });
```

### API Error Tracking

```typescript
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest) {
  try {
    // Your API logic
  } catch (error) {
    logger.captureAPIError(
      "/api/blogs",
      "POST",
      error,
      500,
      { userId: session.user.id }
    );
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
```

### Database Error Tracking

```typescript
import { logger } from "@/lib/logger";

try {
  const user = await prisma.user.create({ data: userData });
} catch (error) {
  logger.captureDatabaseError("user.create", error, {
    email: userData.email,
  });
  throw error;
}
```

### Authentication Error Tracking

```typescript
import { logger } from "@/lib/logger";

try {
  const session = await getServerSession(authOptions);
  if (!session) {
    logger.captureAuthError("session_not_found", new Error("No session"));
  }
} catch (error) {
  logger.captureAuthError("auth_failed", error);
}
```

### Setting User Context

```typescript
import { logger } from "@/lib/logger";

// After successful login
logger.setUser({
  id: user.id,
  email: user.email,
  username: user.username,
});

// On logout
logger.clearUser();
```

### Adding Breadcrumbs

```typescript
import { logger } from "@/lib/logger";

logger.addBreadcrumb("User clicked checkout", "user_action", {
  cartTotal: 99.99,
  itemCount: 3,
});
```

---

## 🔒 Security & Privacy

### Automatic Data Filtering

The following data is automatically filtered:

1. **URL Parameters:**
   - `token`, `password`, `api_key` → Replaced with `REDACTED`

2. **Headers:**
   - `authorization`, `cookie`, `x-api-key` → Replaced with `REDACTED`

3. **Request Body:**
   - `password`, `token`, `apiKey`, `secret` → Replaced with `REDACTED`

### Session Replay Privacy

- All text is masked by default
- All media (images, videos) is blocked
- Only UI interactions and errors are captured

### Development Mode

- No events are sent to Sentry in development
- All logs go to console instead
- Saves your Sentry quota

---

## 📊 Monitoring Dashboard

### Access Your Dashboard

1. Go to [https://sentry.io/](https://sentry.io/)
2. Select your project
3. View:
   - **Issues:** All errors grouped and prioritized
   - **Performance:** API response times, database queries
   - **Replays:** Session recordings with errors
   - **Releases:** Track errors by deployment

### Key Metrics to Monitor

1. **Error Rate:** Errors per minute/hour
2. **Affected Users:** How many users hit errors
3. **Response Time:** API endpoint performance
4. **Crash-Free Sessions:** Percentage of error-free sessions

---

## 🎛️ Configuration Options

### Adjust Sample Rates

In `sentry.client.config.ts` and `sentry.server.config.ts`:

```typescript
// Performance monitoring sample rate
tracesSampleRate: 0.1, // 10% of transactions (adjust based on traffic)

// Session replay sample rates
replaysOnErrorSampleRate: 1.0, // 100% of error sessions
replaysSessionSampleRate: 0.1, // 10% of all sessions
```

### Ignore Specific Errors

In `sentry.client.config.ts`:

```typescript
ignoreErrors: [
  'NetworkError',
  'ResizeObserver loop limit exceeded',
  // Add more patterns to ignore
],
```

---

## 🧪 Testing Sentry Integration

### Test Error Capture

Create a test page or add to existing page:

```typescript
"use client";

import { logger } from "@/lib/logger";

export default function TestPage() {
  const testError = () => {
    try {
      throw new Error("Test error for Sentry");
    } catch (error) {
      logger.error("Test error triggered", error, {
        testData: "This is a test",
      });
    }
  };

  return (
    <button onClick={testError}>
      Test Sentry Error
    </button>
  );
}
```

### Verify in Sentry Dashboard

1. Click the test button
2. Wait 10-30 seconds
3. Check Sentry dashboard for the error
4. You should see the error with full context

---

## 💰 Pricing & Quotas

### Free Tier Includes:
- 5,000 errors/month
- 10,000 performance units/month
- 500 replay sessions/month
- 1 team member
- 30 days data retention

### Recommendations:
- Start with free tier
- Monitor usage in Sentry dashboard
- Adjust sample rates if approaching limits
- Upgrade if needed (starts at $26/month)

---

## 🔧 Troubleshooting

### Errors Not Appearing in Sentry

1. **Check DSN:** Verify `NEXT_PUBLIC_SENTRY_DSN` is set correctly
2. **Check Environment:** Errors only sent in production mode
3. **Check Network:** Ensure Sentry endpoints aren't blocked
4. **Check Console:** Look for Sentry initialization errors

### Source Maps Not Working

1. **Set Auth Token:** Add `SENTRY_AUTH_TOKEN` to `.env`
2. **Set Org/Project:** Add `SENTRY_ORG` and `SENTRY_PROJECT`
3. **Build Production:** Source maps only uploaded in production builds

### High Quota Usage

1. **Reduce Sample Rates:** Lower `tracesSampleRate` and `replaysSessionSampleRate`
2. **Add Ignore Patterns:** Filter out noisy errors
3. **Upgrade Plan:** If legitimately high traffic

---

## 📈 Best Practices

### 1. Use Structured Logging
```typescript
// Good
logger.error("Payment failed", error, {
  userId: user.id,
  amount: 99.99,
  paymentMethod: "card",
});

// Bad
console.error("Payment failed for user 123");
```

### 2. Set User Context Early
```typescript
// In your auth callback or middleware
if (session?.user) {
  logger.setUser({
    id: session.user.id,
    email: session.user.email,
  });
}
```

### 3. Add Breadcrumbs for Context
```typescript
logger.addBreadcrumb("Started checkout", "navigation");
logger.addBreadcrumb("Added payment info", "user_action");
// Error occurs here - breadcrumbs show the path
```

### 4. Use Custom Tags
```typescript
logger.setTag("feature", "blog-generation");
logger.setTag("ai-provider", "openai");
```

### 5. Monitor Performance
```typescript
import { Sentry } from "@/lib/logger";

const transaction = Sentry.startTransaction({
  name: "Generate Blog Post",
  op: "ai.generation",
});

try {
  // Your operation
  await generateBlogPost();
} finally {
  transaction.finish();
}
```

---

## 🎉 Benefits

### Before (Console Logs):
- ❌ Logs lost after page refresh
- ❌ No error aggregation
- ❌ No user context
- ❌ No performance tracking
- ❌ Manual log searching
- ❌ No alerting

### After (Sentry):
- ✅ Persistent error tracking
- ✅ Automatic error grouping
- ✅ Full user context
- ✅ Performance monitoring
- ✅ Searchable dashboard
- ✅ Email/Slack alerts
- ✅ Session replay
- ✅ Release tracking

---

## 📞 Support

- **Sentry Docs:** [https://docs.sentry.io/](https://docs.sentry.io/)
- **Next.js Guide:** [https://docs.sentry.io/platforms/javascript/guides/nextjs/](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- **Community:** [https://discord.gg/sentry](https://discord.gg/sentry)

---

## ✅ Checklist

- [x] Sentry SDK installed
- [x] Configuration files created
- [x] Logger utility implemented
- [x] Environment variables documented
- [x] Security filters configured
- [x] Privacy controls enabled
- [ ] Sentry account created (User action required)
- [ ] DSN added to `.env` (User action required)
- [ ] Test error sent and verified (User action required)

---

*Setup completed on April 10, 2026*
