import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Fix blog slugs - remove certification name duplication
 * URL structure: /blogs/[certificationSlug]/[blogSlug]
 * Blog slug should NOT contain certification name
 */
async function fixBlogSlugs() {
  console.log('🔧 Fixing blog slugs - removing certification name duplication...\n');

  const blogs = await prisma.blog.findMany({
    include: {
      certification: true,
      topic: true,
      concept: true,
    }
  });

  console.log(`Found ${blogs.length} blogs to process\n`);

  let updatedCount = 0;

  for (const blog of blogs) {
    const oldSlug = blog.slug;
    let newSlug = '';
    
    if (blog.certification && blog.topic && blog.concept) {
      // Concept-level blog: topic-concept
      newSlug = `${blog.topic.slug}-${blog.concept.slug}`;
    } else if (blog.certification && blog.topic) {
      // Topic-level blog: topic-overview
      newSlug = `${blog.topic.slug}-overview`;
    } else if (blog.certification) {
      // Certification-level blog: guide
      newSlug = `guide`;
    } else {
      // Skip if no certification
      console.log(`⚠ Skipping "${blog.title}" - no certification linked`);
      continue;
    }

    if (newSlug !== oldSlug && newSlug) {
      // Ensure uniqueness within certification
      let finalSlug = newSlug;
      let counter = 1;
      
      while (true) {
        const existing = await prisma.blog.findFirst({
          where: { 
            certificationId: blog.certificationId,
            slug: finalSlug,
            id: { not: blog.id }
          }
        });
        
        if (!existing) {
          break;
        }
        
        finalSlug = `${newSlug}-${counter}`;
        counter++;
      }

      await prisma.blog.update({
        where: { id: blog.id },
        data: { slug: finalSlug }
      });

      console.log(`✓ Updated: "${blog.title}"`);
      console.log(`  Old: ${oldSlug}`);
      console.log(`  New: ${finalSlug}`);
      console.log(`  URL: /blogs/${blog.certification.slug}/${finalSlug}\n`);
      
      updatedCount++;
    }
  }

  console.log('\n📊 Summary:');
  console.log(`   Updated: ${updatedCount} blogs`);
  console.log(`   Total:   ${blogs.length} blogs`);
  console.log('\n✅ Blog slug fix complete!');
  console.log('\n📝 New URL structure:');
  console.log('   /blogs/[certification]/[topic-concept]');
  console.log('   Example: /blogs/servicenow-csa/core-configuration-tables-and-fields');
}

fixBlogSlugs()
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
