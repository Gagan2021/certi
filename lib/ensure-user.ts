import { prisma } from "@/lib/prisma";
import { nanoid } from "nanoid";

/**
 * Ensures a user exists in the database
 * Creates the user if they don't exist (for NextAuth compatibility)
 */
export async function ensureUserExists(sessionUser: {
  id: string;
  email?: string | null;
  name?: string | null;
  image?: string | null;
}) {
  try {
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: sessionUser.id },
    });

    if (!existingUser) {
      // Create user if doesn't exist
      const username = `user_${nanoid(6)}`;
      
      const newUser = await prisma.user.create({
        data: {
          id: sessionUser.id,
          email: sessionUser.email || "",
          name: sessionUser.name,
          username,
          image: sessionUser.image,
        },
      });

      // Create UserAnalytics entry
      try {
        await prisma.userAnalytics.create({
          data: {
            userId: newUser.id,
            totalAttempts: 0,
          },
        });
      } catch (analyticsError) {
        console.error("Error creating UserAnalytics:", analyticsError);
      }

      return newUser;
    }

    return existingUser;
  } catch (error) {
    console.error("Error ensuring user exists:", error);
    throw error;
  }
}