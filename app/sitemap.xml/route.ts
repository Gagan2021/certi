
import { prisma } from "@/lib/prisma";

export async function GET() {
    // Always use production URL for sitemap to ensure correct canonical links for SEO, 
    // even when generating/testing locally.
    const baseUrl = "https://certiprep.space";

    // Static pages
    const staticPages = [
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
    ];

    let urls = [...staticPages];

    try {
        // Dynamic certification pages
        const certifications = await prisma.certification.findMany({
            where: { isPublic: true },
            select: {
                slug: true,
                updatedAt: true,
                mockTests: {
                    where: { isPublished: true },
                    select: { updatedAt: true },
                    orderBy: { updatedAt: 'desc' },
                    take: 1
                }
            },
        });

        const certPages = (certifications as { slug: string; updatedAt: Date; mockTests: { updatedAt: Date }[] }[]).flatMap((cert) => {
            const lastMockUpdate = cert.mockTests[0]?.updatedAt || cert.updatedAt;
            return [
                {
                    url: `${baseUrl}/certifications/${cert.slug}`,
                    lastModified: cert.updatedAt,
                    changeFrequency: "weekly",
                    priority: 0.8,
                },
                {
                    url: `${baseUrl}/mock-tests/${cert.slug}`,
                    lastModified: lastMockUpdate,
                    changeFrequency: "daily",
                    priority: 0.8,
                }
            ];
        });
        urls = [...urls, ...certPages];

        // Topic pages
        const topics = await prisma.topic.findMany({
            where: {
                certification: { isPublic: true }
            },
            select: {
                slug: true,
                updatedAt: true,
                certification: {
                    select: { slug: true },
                },
            },
        });

        const topicPages = (topics as { slug: string; updatedAt: Date; certification: { slug: string } }[]).flatMap((topic) => [
            {
                url: `${baseUrl}/certifications/${topic.certification.slug}/${topic.slug}/practice/basic`,
                lastModified: topic.updatedAt,
                changeFrequency: "weekly",
                priority: 0.7,
            },
            {
                url: `${baseUrl}/certifications/${topic.certification.slug}/${topic.slug}/practice/standard`,
                lastModified: topic.updatedAt,
                changeFrequency: "weekly",
                priority: 0.7,
            },
            {
                url: `${baseUrl}/certifications/${topic.certification.slug}/${topic.slug}/practice/advanced`,
                lastModified: topic.updatedAt,
                changeFrequency: "weekly",
                priority: 0.7,
            },
        ]);
        urls = [...urls, ...topicPages];

        // Blog pages
        const blogs = await prisma.blog.findMany({
            where: { status: 'published' },
            select: {
                slug: true,
                updatedAt: true,
                category: {
                    select: { slug: true },
                },
            },
        });

        const blogPages = (blogs as { slug: string; updatedAt: Date; category: { slug: string } | null }[]).flatMap((blog) => {
            if (!blog.category) return [];
            return [{
                url: `${baseUrl}/blogs/${blog.category.slug}/${blog.slug}`,
                lastModified: blog.updatedAt,
                changeFrequency: "weekly",
                priority: 0.7,
            }];
        });
        urls = [...urls, ...blogPages];

    } catch (error) {
        console.error("Error generating sitemap:", error);
    }

    // Generate XML
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => {
        return `  <url>
    <loc>${url.url}</loc>
    <lastmod>${url.lastModified instanceof Date ? url.lastModified.toISOString() : new Date().toISOString()}</lastmod>
    <changefreq>${url.changeFrequency}</changefreq>
    <priority>${url.priority}</priority>
  </url>`;
    }).join('\n')}
</urlset>`;

    return new Response(sitemapXml, {
        headers: {
            'Content-Type': 'application/xml',
            'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
    });
}
