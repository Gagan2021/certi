
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const blog = await prisma.blog.findFirst({
        where: {
            content: {
                contains: '<details'
            }
        },
        include: {
            category: true
        }
    });

    if (blog) {
        console.log(`Found blog: /blogs/${blog.category.slug}/${blog.slug}`);
        console.log('Snippet:', blog.content.substring(0, 100));
    } else {
        console.log('No blog found with details tag');
        const anyBlog = await prisma.blog.findFirst({ include: { category: true } });
        if (anyBlog) {
            console.log(`Fallback blog: /blogs/${anyBlog.category.slug}/${anyBlog.slug}`);
        } else {
            console.log('No blogs at all');
        }
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
