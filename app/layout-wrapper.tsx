"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/footer";

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-col min-h-screen">
      {children}
      {!pathname?.startsWith("/admin") && !pathname?.includes("/mock-tests/start") && <Footer />}
    </div>
  );
}

