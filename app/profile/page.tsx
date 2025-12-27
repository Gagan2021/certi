import { Metadata } from "next";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/navbar";
import { ProfileForm } from "@/components/profile/profile-form";

export const metadata: Metadata = {
  title: "Profile - Edit Your Account",
  description: "Update your profile information, username, and password",
};

export default async function ProfilePage() {
  const session = await requireAuth("/profile");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      username: true,
      image: true,
      passwordHash: true,
    },
  });

  if (!user) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="container py-12">
          <p>User not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="container py-12 max-w-2xl">
        <div className="space-y-8">
          <div>
            <h1 className="text-4xl font-bold mb-4">Profile Settings</h1>
            <p className="text-muted-foreground">
              Manage your account information and preferences
            </p>
          </div>

          <ProfileForm user={user} />
        </div>
      </div>
    </div>
  );
}

