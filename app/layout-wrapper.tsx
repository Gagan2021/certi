"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/footer";
import { ErrorBoundary, useErrorHandler } from "@/components/error-boundary";

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Initialize global error handlers
  useErrorHandler();

  // Hide footer on admin pages and exam mode (mock test start pages)
  const isAdmin = pathname?.startsWith("/admin");
  const isExamMode = pathname?.includes("/start");
  const hideFooter = isAdmin || isExamMode;

  return (
    <ErrorBoundary>
      <div className={`flex flex-col ${isExamMode ? 'h-screen overflow-hidden' : 'min-h-screen'}`}>
        {children}
        {!hideFooter && <Footer />}
      </div>
    </ErrorBoundary>
  );
}
