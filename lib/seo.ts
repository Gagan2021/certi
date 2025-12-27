import { Metadata } from "next";

interface StructuredData {
  "@context": string;
  "@type": string;
  [key: string]: any;
}

/**
 * Generate QAPage structured data for questions
 */
export function generateQAPageSchema(
  question: string,
  answers: Array<{ text: string; isCorrect: boolean }>,
  explanation?: string
): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answers.find((a) => a.isCorrect)?.text || explanation || "",
      },
    },
  };
}

/**
 * Generate BreadcrumbList structured data
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Generate Course structured data for certifications
 */
export function generateCourseSchema(
  name: string,
  description: string,
  provider: string,
  url: string
): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name,
    description,
    provider: {
      "@type": "Organization",
      name: provider,
    },
    url,
  };
}

/**
 * Generate metadata for certification pages
 */
export function generateCertificationMetadata(
  name: string,
  description?: string,
  slug?: string
): Metadata {
  return {
    title: `${name} - Practice Tests & Mock Exams`,
    description: description || `Practice ${name} certification with topic-wise questions and full mock tests`,
    openGraph: {
      title: `${name} - Practice Tests`,
      description: description || `Practice ${name} certification`,
      type: "website",
    },
    alternates: {
      canonical: slug ? `/certifications/${slug}` : undefined,
    },
  };
}

