import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  try {
    // Superadmin (global, no tenant)
    const superHash = await bcrypt.hash("superadmin123", 10);
    const existingSuper = await prisma.user.findFirst({ where: { username: "superadmin", role: "superadmin" } });
    if (!existingSuper) {
      await prisma.user.create({ data: { username: "superadmin", passwordHash: superHash, role: "superadmin", isOnboarded: true } });
      console.log("Created superadmin (username: superadmin, password: superadmin123)");
    } else {
      console.log("Superadmin already exists");
    }

    // Create two sample tenants with data
    // await createTenantWithData("SCHOOL_A", "Sunrise Public School", "sunrise_admin", "+911234567890");
    // await createTenantWithData("SCHOOL_B", "Greenfield High", "green_admin", "+919876543210");

    console.log("Seeding complete.");
  } catch (err) {
    console.error("Seed failed", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();