import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixOAuthIssue() {
  try {
    const adminEmail = "chaudharygagan661@gmail.com";
    
    console.log(`🔍 Checking OAuth issue for: ${adminEmail}`);
    
    // Check existing user
    const user = await prisma.user.findUnique({
      where: { email: adminEmail },
      include: {
        accounts: true,
        sessions: true
      }
    });
    
    if (user) {
      console.log(`👤 Found user: ${user.name} (${user.email})`);
      console.log(`📱 Accounts: ${user.accounts.length}`);
      console.log(`🔐 Sessions: ${user.sessions.length}`);
      
      // Delete all existing sessions and accounts for clean login
      await prisma.session.deleteMany({
        where: { userId: user.id }
      });
      
      await prisma.account.deleteMany({
        where: { userId: user.id }
      });
      
      console.log("🧹 Cleaned up existing sessions and accounts");
      console.log("✅ Now try logging in again with Google");
    } else {
      console.log("❌ No user found with this email");
    }
    
  } catch (error) {
    console.error("❌ Error fixing OAuth issue:", error);
  } finally {
    await prisma.$disconnect();
  }
}

fixOAuthIssue();