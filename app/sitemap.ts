import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXTAUTH_URL || "https://certplatform.com";

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/certifications`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/analytics`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/leaderboard`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  // Dynamic certification pages
  try {
    const certifications = await prisma.certification.findMany({
      select: { slug: true, updatedAt: true },
    });

    const certPages: MetadataRoute.Sitemap = certifications.map((cert) => ({
      url: `${baseUrl}/certifications/${cert.slug}`,
      lastModified: cert.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    // Topic pages
    const topics = await prisma.topic.findMany({
      include: {
        certification: {
          select: { slug: true },
        },
      },
      select: {
        slug: true,
        updatedAt: true,
        certification: {
          select: { slug: true },
        },
      },
    });

    const topicPages: MetadataRoute.Sitemap = topics.flatMap((topic) => [
      {
        url: `${baseUrl}/${topic.certification.slug}/${topic.slug}/practice/basic`,
        lastModified: topic.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      },
      {
        url: `${baseUrl}/${topic.certification.slug}/${topic.slug}/practice/standard`,
        lastModified: topic.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      },
      {
        url: `${baseUrl}/${topic.certification.slug}/${topic.slug}/practice/advanced`,
        lastModified: topic.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      },
      {
        url: `${baseUrl}/${topic.certification.slug}/mock-tests`,
        lastModified: topic.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      },
    ]);

    return [...staticPages, ...certPages, ...topicPages];
  } catch (error) {
    console.error("Error generating sitemap:", error);
    return staticPages;
  }
}

