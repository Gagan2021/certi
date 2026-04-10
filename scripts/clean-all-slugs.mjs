import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clean up all slugs - topics, concepts, and blogs
 */
async function cleanAllSlugs() {
  console.log('🧹 Starting comprehensive slug cleanup...\n');

  // Step 1: Clean Topic Slugs
  console.log('📁 Cleaning Topic Slugs...');
  const topics = await prisma.topic.findMany();
  let topicUpdated = 0;

  for (const topic of topics) {
    const oldSlug = topic.slug;
    
    // Remove timestamps from topic slugs
    const cleanSlug = oldSlug
      .replace(/\d{13,}/g, '')  // Remove timestamps
      .replace(/--+/g, '-')     // Replace multiple dashes
      .replace(/-+$/g, '')      // Remove trailing dashes
      .replace(/^-+/g, '');     // Remove leading dashes

    if (cleanSlug !== oldSlug && cleanSlug) {
      // Ensure uniqueness within certification
      let finalSlug = cleanSlug;
      let counter = 1;
      
      while (true) {
        const existing = await prisma.topic.findFirst({
          where: { 
            certificationId: topic.certificationId,
            slug: finalSlug 
          }
        });
        
        if (!existing || existing.id === topic.id) {
          break;
        }
        
        finalSlug = `${cleanSlug}-${counter}`;
        counter++;
      }

      await prisma.topic.update({
        where: { id: topic.id },
        data: { slug: finalSlug }
      });

      console.log(`  ✓ Topic: ${topic.name}`);
      console.log(`    Old: ${oldSlug}`);
      console.log(`    New: ${finalSlug}\n`);
      topicUpdated++;
    }
  }

  // Step 2: Clean Concept Slugs
  console.log('\n📄 Cleaning Concept Slugs...');
  const concepts = await prisma.concept.findMany();
  let conceptUpdated = 0;

  for (const concept of concepts) {
    const oldSlug = concept.slug;
    
    // Remove timestamps and random suffixes from concept slugs
    const cleanSlug = oldSlug
      .replace(/\d{13,}/g, '')  // Remove timestamps
      .replace(/-[a-z0-9]{6}$/i, '')  // Remove 6-char random suffix at end
      .replace(/--+/g, '-')     // Replace multiple dashes
      .replace(/-+$/g, '')      // Remove trailing dashes
      .replace(/^-+/g, '');     // Remove leading dashes

    if (cleanSlug !== oldSlug && cleanSlug) {
      // Ensure uniqueness within topic
      let finalSlug = cleanSlug;
      let counter = 1;
      
      while (true) {
        const existing = await prisma.concept.findFirst({
          where: { 
            topicId: concept.topicId,
            slug: finalSlug 
          }
        });
        
        if (!existing || existing.id === concept.id) {
          break;
        }
        
        finalSlug = `${cleanSlug}-${counter}`;
        counter++;
      }

      await prisma.concept.update({
        where: { id: concept.id },
        data: { slug: finalSlug }
      });

      console.log(`  ✓ Concept: ${concept.name}`);
      console.log(`    Old: ${oldSlug}`);
      console.log(`    New: ${finalSlug}\n`);
      conceptUpdated++;
    }
  }

  // Step 3: Clean Blog Slugs (rebuild from clean topic/concept slugs)
  console.log('\n📝 Cleaning Blog Slugs...');
  const blogs = await prisma.blog.findMany({
    include: {
      certification: true,
      topic: true,
      concept: true,
    }
  });
  let blogUpdated = 0;

  for (const blog of blogs) {
    const oldSlug = blog.slug;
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
        .replace(/\d{13,}/g, '')
        .replace(/-[a-z0-9]{6}$/i, '')
        .replace(/--+/g, '-')
        .replace(/-+$/g, '')
        .replace(/^-+/g, '');
    }

    if (newSlug !== oldSlug && newSlug) {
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
        
        finalSlug = `${newSlug}-${counter}`;
        counter++;
      }

      await prisma.blog.update({
        where: { id: blog.id },
        data: { slug: finalSlug }
      });

      console.log(`  ✓ Blog: ${blog.title}`);
      console.log(`    Old: ${oldSlug}`);
      console.log(`    New: ${finalSlug}\n`);
      blogUpdated++;
    }
  }

  console.log('\n📊 Summary:');
  console.log(`   Topics Updated:   ${topicUpdated}`);
  console.log(`   Concepts Updated: ${conceptUpdated}`);
  console.log(`   Blogs Updated:    ${blogUpdated}`);
  console.log('\n✅ Comprehensive slug cleanup complete!');
}

cleanAllSlugs()
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
