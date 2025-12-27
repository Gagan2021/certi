import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { LayoutWrapper } from "@/app/layout-wrapper";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Certification Practice Platform - Master IT Certifications",
    template: "%s | Certification Practice Platform",
  },
  description: "AI-powered certification exam practice platform with topic-wise practice, mock tests, adaptive retests, and comprehensive analytics.",
  keywords: ["certification", "exam practice", "IT certification", "AWS", "Azure", "Kubernetes", "practice tests"],
  authors: [{ name: "Certification Practice Platform" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://certplatform.com",
    siteName: "Certification Practice Platform",
    title: "Crack Any IT Certification with AI-Powered Practice Tests",
    description: "Topic-wise practice • Full mock exams • Adaptive retests",
  },
  twitter: {
    card: "summary_large_image",
    title: "Certification Practice Platform",
    description: "AI-powered certification exam practice platform",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <LayoutWrapper>{children}</LayoutWrapper>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}

