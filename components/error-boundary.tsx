"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        // Log error to console in development
        if (process.env.NODE_ENV === "development") {
            console.error("Error Boundary caught an error:", error, errorInfo);
        }

        // You can also log to an error reporting service here
        // Example: Sentry.captureException(error);
    }

    private handleRetry = () => {
        this.setState({ hasError: false, error: undefined });
    };

    public render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center">
                    <div className="p-4 rounded-full bg-destructive/10 mb-4">
                        <AlertTriangle className="h-8 w-8 text-destructive" />
                    </div>
                    <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
                    <p className="text-muted-foreground mb-4 max-w-md">
                        We encountered an unexpected error. Please try refreshing the page or contact support if the problem persists.
                    </p>
                    <div className="flex gap-3">
                        <Button onClick={this.handleRetry} variant="default">
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Try Again
                        </Button>
                        <Button onClick={() => window.location.reload()} variant="outline">
                            Refresh Page
                        </Button>
                    </div>
                    {process.env.NODE_ENV === "development" && this.state.error && (
                        <details className="mt-6 text-left max-w-lg">
                            <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                                Error Details (Development Only)
                            </summary>
                            <pre className="mt-2 p-4 bg-muted rounded-lg text-xs overflow-auto">
                                {this.state.error.message}
                                {"\n\n"}
                                {this.state.error.stack}
                            </pre>
                        </details>
                    )}
                </div>
            );
        }

        return this.props.children;
    }
}

// Client-side error handler hook
export function useErrorHandler() {
    React.useEffect(() => {
        // Global error handler
        const handleError = (event: ErrorEvent) => {
            console.error("[Global Error]", event.error);
            // Prevent default error handling in production
            if (process.env.NODE_ENV === "production") {
                event.preventDefault();
            }
        };

        // Unhandled promise rejection handler
        const handleRejection = (event: PromiseRejectionEvent) => {
            console.error("[Unhandled Promise Rejection]", event.reason);
            if (process.env.NODE_ENV === "production") {
                event.preventDefault();
            }
        };

        window.addEventListener("error", handleError);
        window.addEventListener("unhandledrejection", handleRejection);

        return () => {
            window.removeEventListener("error", handleError);
            window.removeEventListener("unhandledrejection", handleRejection);
        };
    }, []);
}
