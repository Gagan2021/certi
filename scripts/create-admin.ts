import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function createAdmin() {
  try {
    // Replace with your email
    const adminEmail = process.env.ADMIN_EMAIL || "admin@example.com";
    
    console.log(`Creating admin user for: ${adminEmail}`);
    
    // Check if admin already exists
    const existingAdmin = await prisma.adminUser.findUnique({
      where: { email: adminEmail }
    });
    
    if (existingAdmin) {
      console.log("✅ Admin user already exists!");
      console.log(`Name: ${existingAdmin.name}`);
      console.log(`Email: ${existingAdmin.email}`);
      console.log(`Role: ${existingAdmin.role}`);
      return;
    }
    
    // Create admin user
    const adminUser = await prisma.adminUser.create({
      data: {
        email: adminEmail,
        name: "Admin User",
        role: "ADMIN",
        image: null
      }
    });
    
    console.log("✅ Admin user created successfully!");
    console.log(`Name: ${adminUser.name}`);
    console.log(`Email: ${adminUser.email}`);
    console.log(`Role: ${adminUser.role}`);
    
    // Also update the regular User table if exists
    const regularUser = await prisma.user.findUnique({
      where: { email: adminEmail }
    });
    
    if (regularUser) {
      await prisma.user.update({
        where: { email: adminEmail },
        data: { role: "ADMIN" }
      });
      console.log("✅ Updated regular user role to ADMIN");
    }
    
  } catch (error) {
    console.error("❌ Error creating admin user:", error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();