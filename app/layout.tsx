import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { LayoutWrapper } from "@/app/layout-wrapper";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import Script from "next/script";
import { RedirectCheck } from "@/components/redirect-check";

const inter = Inter({ subsets: ["latin"], display: "swap" });

// SEO Keywords for better keyword distribution
const seoKeywords = [
  "IT Certifications",
  "AWS Certification Practice",
  "Azure Certification Exam",
  "Kubernetes CKA CKAD",
  "Cloud Certification Practice Tests",
  "Mock Tests",
  "CertiPrep",
  "IT Exam Preparation",
  "Practice Questions",
  "Certification Exam Simulator",
  "CompTIA Practice Tests",
  "Google Cloud Certification",
  "DevOps Certifications",
  "AI-Powered Learning"
];

export const metadata: Metadata = {
  title: {
    default: "CertiPrep - Master IT Certifications with AI-Powered Practice Tests",
    template: "%s | CertiPrep - IT Certification Practice Platform",
  },
  // Updated meta description: 150-220 characters with keywords
  description: "Master AWS, Azure, Kubernetes & 50+ IT certifications with CertiPrep. AI-powered practice tests, topic-wise questions, full mock exams & adaptive learning. Start free practice today and ace your certification exam!",
  keywords: seoKeywords,
  authors: [{ name: "CertiPrep Team" }],
  creator: "CertiPrep",
  publisher: "CertiPrep",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://certiprep.space"),

  // Canonical URL configuration
  alternates: {
    canonical: "/",
  },

  // Favicon and icons
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.png",
  },

  // Manifest for PWA
  manifest: "/manifest.json",

  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://certiprep.space",
    siteName: "CertiPrep",
    title: "CertiPrep - Master IT Certifications with AI-Powered Practice Tests",
    description: "Practice AWS, Azure, Kubernetes & 50+ IT certifications with AI-powered mock tests. Topic-wise practice, full exams & adaptive retests. Join 5K+ learners!",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "CertiPrep - AI-Powered IT Certification Practice Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CertiPrep - Master IT Certifications with AI-Powered Practice Tests",
    creator: "@certiprep",
    description: "Practice AWS, Azure, Kubernetes & 50+ IT certifications. AI-powered mock tests, topic-wise questions & adaptive learning. Start free!",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
  },
  category: "Education",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a1a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const adsenseId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Preconnect to important domains for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* DNS Prefetch for analytics */}
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />

        {/* Favicon fallback for older browsers */}
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className={inter.className}>
        <RedirectCheck />
        {/* Google Analytics */}

        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}', {
                  page_path: window.location.pathname,
                });
              `}
            </Script>
          </>
        )}

        {/* Google AdSense */}
        {adsenseId && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseId}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}

        <Providers>
          <LayoutWrapper>{children}</LayoutWrapper>
          <Toaster />
          <SonnerToaster position="top-right" richColors />
        </Providers>
      </body>
    </html>
  );
}
