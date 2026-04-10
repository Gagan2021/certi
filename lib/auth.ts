import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      allowDangerousEmailAccountLinking: true, // Allow linking accounts with same email
    }),
  ],
  session: {
    strategy: "database", // Use database strategy instead of JWT
  },
  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      // Allow sign in for all users
      return true;
    },
    async session({ session, user }) {
      if (session.user && user) {
        // Ensure session.user.id is ALWAYS set
        session.user.id = user.id;
        session.user.email = user.email || "";
        session.user.name = user.name || null;

        // Use role from User model (cast to any as prisma client might be locked)
        let userRole = (user as any).role;

        // Lazy migration: If role is missing or USER, check AdminUser table for existing admins
        if (!userRole || userRole === "USER") {
          try {
            // Check if email matches environment super-admin
            if (process.env.ADMIN_EMAIL && user.email === process.env.ADMIN_EMAIL) {
              userRole = "ADMIN";
              // Don't need to check DB if env matches
            } else {
              const adminUser = await prisma.adminUser.findUnique({
                where: { email: user.email || "" },
              });
              if (adminUser?.role === "ADMIN") {
                userRole = "ADMIN";
                // Async update the user record to match
                await prisma.user.update({
                  where: { id: user.id },
                  data: { role: "ADMIN" },
                });
              }
            }
          } catch (e) {
            // Ignore error
          }
        }

        session.user.role = userRole || "USER";
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      try {
        // Auto-generate username if missing
        if (!user.username) {
          const { nanoid } = await import("nanoid");
          const username = `user_${nanoid(6)}`;

          await prisma.user.update({
            where: { id: user.id },
            data: { username },
          });
        }

        // Create UserAnalytics entry for new user
        try {
          await prisma.userAnalytics.create({
            data: {
              userId: user.id,
              totalAttempts: 0,
            },
          });
        } catch (analyticsError) {
          console.error("Error creating UserAnalytics:", analyticsError);
        }

        // Set role for the first user
        try {
          const userCount = await prisma.user.count();
          if (userCount === 1) {
            await prisma.user.update({
              where: { id: user.id },
              data: { role: "ADMIN" },
            });
          }
        } catch (error) {
          console.error("Error setting initial role:", error);
        }
      } catch (error) {
        console.error("Error in createUser event:", error);
      }
    },
  },
  pages: {
    signIn: "/login",
    error: "/auth/error",
  },
  debug: process.env.NODE_ENV !== "production",
};

// Extend NextAuth types
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      role: string;
    };
  }

  interface User {
    username?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    email?: string;
    name?: string;
  }
}
