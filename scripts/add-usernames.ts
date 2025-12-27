import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Get all users without username
  const usersWithoutUsername = await prisma.user.findMany({
    where: {
      username: null,
    },
  });

  console.log(`Found ${usersWithoutUsername.length} users without username`);

  // Generate usernames for each user
  for (const user of usersWithoutUsername) {
    const { nanoid } = await import("nanoid");
    const username = `user_${nanoid(6)}`;
    
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: { username },
      });
      console.log(`Updated user ${user.email} with username: ${username}`);
    } catch (error) {
      console.error(`Error updating user ${user.email}:`, error);
    }
  }

  console.log("Done!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

