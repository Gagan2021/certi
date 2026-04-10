import * as Sentry from "@sentry/nextjs";

/**
 * Centralized logging utility for the application
 * Uses Sentry in production, console in development
 */

type LogLevel = "info" | "warn" | "error" | "debug";

interface LogContext {
  [key: string]: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === "development";

  /**
   * Log an informational message
   */
  info(message: string, context?: LogContext) {
    if (this.isDevelopment) {
      console.log(`[INFO] ${message}`, context || "");
    } else {
      Sentry.captureMessage(message, {
        level: "info",
        extra: context,
      });
    }
  }

  /**
   * Log a warning message
   */
  warn(message: string, context?: LogContext) {
    if (this.isDevelopment) {
      console.warn(`[WARN] ${message}`, context || "");
    } else {
      Sentry.captureMessage(message, {
        level: "warning",
        extra: context,
      });
    }
  }

  /**
   * Log an error
   */
  error(message: string, error?: Error | unknown, context?: LogContext) {
    if (this.isDevelopment) {
      console.error(`[ERROR] ${message}`, error, context || "");
    } else {
      if (error instanceof Error) {
        Sentry.captureException(error, {
          extra: {
            message,
            ...context,
          },
        });
      } else {
        Sentry.captureMessage(message, {
          level: "error",
          extra: {
            error,
            ...context,
          },
        });
      }
    }
  }

  /**
   * Log a debug message (only in development)
   */
  debug(message: string, context?: LogContext) {
    if (this.isDevelopment) {
      console.debug(`[DEBUG] ${message}`, context || "");
    }
  }

  /**
   * Set user context for error tracking
   */
  setUser(user: { id: string; email?: string; username?: string }) {
    if (!this.isDevelopment) {
      Sentry.setUser({
        id: user.id,
        email: user.email,
        username: user.username,
      });
    }
  }

  /**
   * Clear user context
   */
  clearUser() {
    if (!this.isDevelopment) {
      Sentry.setUser(null);
    }
  }

  /**
   * Add breadcrumb for debugging
   */
  addBreadcrumb(message: string, category: string, data?: LogContext) {
    if (!this.isDevelopment) {
      Sentry.addBreadcrumb({
        message,
        category,
        data,
        level: "info",
      });
    }
  }

  /**
   * Set custom context
   */
  setContext(name: string, context: LogContext) {
    if (!this.isDevelopment) {
      Sentry.setContext(name, context);
    }
  }

  /**
   * Set custom tag
   */
  setTag(key: string, value: string) {
    if (!this.isDevelopment) {
      Sentry.setTag(key, value);
    }
  }

  /**
   * Capture API error with additional context
   */
  captureAPIError(
    endpoint: string,
    method: string,
    error: Error | unknown,
    statusCode?: number,
    context?: LogContext
  ) {
    const errorContext = {
      endpoint,
      method,
      statusCode,
      ...context,
    };

    if (this.isDevelopment) {
      console.error(`[API ERROR] ${method} ${endpoint}`, error, errorContext);
    } else {
      if (error instanceof Error) {
        Sentry.captureException(error, {
          tags: {
            type: "api_error",
            endpoint,
            method,
          },
          extra: errorContext,
        });
      } else {
        Sentry.captureMessage(`API Error: ${method} ${endpoint}`, {
          level: "error",
          tags: {
            type: "api_error",
            endpoint,
            method,
          },
          extra: {
            error,
            ...errorContext,
          },
        });
      }
    }
  }

  /**
   * Capture database error
   */
  captureDatabaseError(
    operation: string,
    error: Error | unknown,
    context?: LogContext
  ) {
    const errorContext = {
      operation,
      type: "database_error",
      ...context,
    };

    if (this.isDevelopment) {
      console.error(`[DB ERROR] ${operation}`, error, errorContext);
    } else {
      if (error instanceof Error) {
        Sentry.captureException(error, {
          tags: {
            type: "database_error",
            operation,
          },
          extra: errorContext,
        });
      }
    }
  }

  /**
   * Capture authentication error
   */
  captureAuthError(
    action: string,
    error: Error | unknown,
    context?: LogContext
  ) {
    const errorContext = {
      action,
      type: "auth_error",
      ...context,
    };

    if (this.isDevelopment) {
      console.error(`[AUTH ERROR] ${action}`, error, errorContext);
    } else {
      if (error instanceof Error) {
        Sentry.captureException(error, {
          tags: {
            type: "auth_error",
            action,
          },
          extra: errorContext,
        });
      }
    }
  }
}

// Export singleton instance
export const logger = new Logger();

// Export Sentry for direct access if needed
export { Sentry };
