import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Set tracesSampleRate to 1.0 to capture 100% of transactions for performance monitoring.
  // We recommend adjusting this value in production
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Filter out sensitive data
  beforeSend(event, hint) {
    // Don't send events in development
    if (process.env.NODE_ENV === "development") {
      return null;
    }

    // Filter out sensitive information from URLs
    if (event.request?.url) {
      event.request.url = event.request.url.replace(/([?&])(token|password|api_key)=[^&]*/gi, '$1$2=REDACTED');
    }

    // Filter out sensitive headers
    if (event.request?.headers) {
      const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
      sensitiveHeaders.forEach(header => {
        if (event.request?.headers?.[header]) {
          event.request.headers[header] = 'REDACTED';
        }
      });
    }

    // Filter out sensitive data from request body
    if (event.request?.data) {
      const sensitiveFields = ['password', 'token', 'apiKey', 'secret'];
      sensitiveFields.forEach(field => {
        if (typeof event.request?.data === 'object' && event.request.data && (event.request.data as any)[field]) {
          (event.request.data as any)[field] = 'REDACTED';
        }
      });
    }

    return event;
  },

  // Ignore certain errors
  ignoreErrors: [
    // Database connection errors (handled separately)
    'ECONNREFUSED',
    'ETIMEDOUT',
    // Expected errors
    'Unauthorized',
    'Forbidden',
  ],

  // Environment
  environment: process.env.NODE_ENV,
});
