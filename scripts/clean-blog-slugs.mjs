import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clean up blog slugs - remove timestamps and make them AdSense-friendly
 */
async function cleanBlogSlugs() {
  console.log('🧹 Starting blog slug cleanup...\n');

  const blogs = await prisma.blog.findMany({
    include: {
      certification: true,
      topic: true,
      concept: true,
    }
  });

  console.log(`Found ${blogs.length} blogs to process\n`);

  let updatedCount = 0;
  let skippedCount = 0;

  for (const blog of blogs) {
    const oldSlug = blog.slug;
    
    // Check if slug contains timestamp (13+ digits)
    const hasTimestamp = /\d{13,}/.test(oldSlug);
    
    if (!hasTimestamp) {
      console.log(`✓ Skipping "${blog.title}" - slug already clean`);
      skippedCount++;
      continue;
    }

    // Generate new clean slug
    let newSlug = '';
    
    if (blog.certification && blog.topic && blog.concept) {
      // Concept-level blog
      newSlug = `${blog.certification.slug}-${blog.topic.slug}-${blog.concept.slug}`;
    } else if (blog.certification && blog.topic) {
      // Topic-level blog
      newSlug = `${blog.certification.slug}-${blog.topic.slug}-overview`;
    } else if (blog.certification) {
      // Certification-level blog
      newSlug = `${blog.certification.slug}-guide`;
    } else {
      // Fallback: clean the existing slug
      newSlug = oldSlug
        .replace(/\d{13,}/g, '') // Remove timestamps
        .replace(/--+/g, '-')    // Replace multiple dashes
        .replace(/-+$/g, '')     // Remove trailing dashes
        .replace(/^-+/g, '');    // Remove leading dashes
    }

    // Ensure uniqueness
    let finalSlug = newSlug;
    let counter = 1;
    
    while (true) {
      const existing = await prisma.blog.findUnique({
        where: { slug: finalSlug }
      });
      
      if (!existing || existing.id === blog.id) {
        break;
      }
      
      // Add counter suffix
      finalSlug = `${newSlug}-${counter}`;
      counter++;
    }

    // Update the blog
    try {
      await prisma.blog.update({
        where: { id: blog.id },
        data: { slug: finalSlug }
      });
      
      console.log(`✓ Updated: "${blog.title}"`);
      console.log(`  Old: ${oldSlug}`);
      console.log(`  New: ${finalSlug}\n`);
      
      updatedCount++;
    } catch (error) {
      console.error(`✗ Failed to update "${blog.title}":`, error);
    }
  }

  console.log('\n📊 Summary:');
  console.log(`   Updated: ${updatedCount} blogs`);
  console.log(`   Skipped: ${skippedCount} blogs (already clean)`);
  console.log(`   Total:   ${blogs.length} blogs`);
  console.log('\n✅ Blog slug cleanup complete!');
}

cleanBlogSlugs()
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
