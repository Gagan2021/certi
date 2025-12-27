import { LoginPage } from "@/components/auth/login-page";
import { prisma } from "@/lib/prisma";

async function checkUserExists(email: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });
    return !!user;
  } catch {
    return false;
  }
}

export default async function Login() {
  return <LoginPage />;
}

