const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("superadmin123", 10);

  const existing = await prisma.user.findFirst({
    where: { username: "superadmin", role: "superadmin" }
  });

  if (existing) {
    console.log("Superadmin already exists. Skipping seed.");
    return;
  }

  await prisma.user.create({
    data: {
      username: "superadmin",
      passwordHash,
      role: "superadmin",
      isOnboarded: true
    }
  });

  console.log("Seed complete. Superadmin -> username: superadmin, password: superadmin123");
}

main()
  .catch((err) => {
    console.error("Seed failed", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });



