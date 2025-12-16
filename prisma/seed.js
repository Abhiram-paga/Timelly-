const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function createTenantWithData(code, name, adminUsername, adminPhone) {
  const passwordHash = await bcrypt.hash("password123", 10);

  // Upsert tenant
  let tenant = await prisma.tenant.findUnique({ where: { code } });
  if (!tenant) {
    tenant = await prisma.tenant.create({ data: { code, name } });
    console.log(`Created tenant ${code}`);
  } else {
    console.log(`Tenant ${code} already exists`);
  }

  // Create school admin for tenant (if not exists)
  const admin = await prisma.user.findFirst({ where: { username: adminUsername, tenantId: tenant.id } });
  if (!admin) {
    await prisma.user.create({
      data: {
        username: adminUsername,
        passwordHash,
        role: "school_admin",
        phone: adminPhone,
        isOnboarded: true,
        tenantId: tenant.id
      }
    });
    console.log(`Created admin ${adminUsername} for ${code}`);
  } else {
    console.log(`Admin ${adminUsername} already exists for ${code}`);
  }

  // Create a teacher
  const teacherUsername = `${code.toLowerCase()}_teacher1`;
  let teacher = await prisma.user.findFirst({ where: { username: teacherUsername, tenantId: tenant.id } });
  if (!teacher) {
    teacher = await prisma.user.create({
      data: {
        username: teacherUsername,
        passwordHash,
        role: "teacher",
        phone: null,
        isOnboarded: true,
        tenantId: tenant.id
      }
    });
    console.log(`Created teacher ${teacherUsername} for ${code}`);
  }

  // Create a class and assign teacher
  const className = "Grade 1";
  let klass = await prisma.class.findFirst({ where: { name: className, tenantId: tenant.id } });
  if (!klass) {
    klass = await prisma.class.create({
      data: {
        name: className,
        section: "A",
        tenantId: tenant.id,
        teacherId: teacher.id
      }
    });
    console.log(`Created class ${className} for ${code}`);
  }

  // Create a parent
  const parentUsername = `${code.toLowerCase()}_parent1`;
  let parent = await prisma.user.findFirst({ where: { username: parentUsername, tenantId: tenant.id } });
  if (!parent) {
    parent = await prisma.user.create({
      data: {
        username: parentUsername,
        passwordHash,
        role: "parent",
        phone: null,
        isOnboarded: true,
        tenantId: tenant.id
      }
    });
    console.log(`Created parent ${parentUsername} for ${code}`);
  }

  // Create a student linked to class and parent
  const studentRoll = `${code}-1`;
  let student = await prisma.student.findFirst({ where: { rollNumber: studentRoll, tenantId: tenant.id } });
  if (!student) {
    student = await prisma.student.create({
      data: {
        firstName: "Test",
        lastName: "Student",
        rollNumber: studentRoll,
        tenantId: tenant.id,
        classId: klass.id,
        parentId: parent.id
      }
    });
    console.log(`Created student ${student.firstName} ${student.lastName} for ${code}`);
  }

  // Post a sample news item
  const newsHeadline = `Welcome to ${name}`;
  const existingNews = await prisma.news.findFirst({ where: { headline: newsHeadline, tenantId: tenant.id } });
  if (!existingNews) {
    await prisma.news.create({
      data: {
        headline: newsHeadline,
        content: `This is the official school ${name} created by seed script.`,
        tenantId: tenant.id,
        authorId: admin ? admin.id : undefined
      }
    });
    console.log(`Created news for ${code}`);
  }

  // Create a sample homework
  const hwTitle = "Welcome Homework";
  const existingHw = await prisma.homework.findFirst({ where: { title: hwTitle, tenantId: tenant.id } });
  if (!existingHw) {
    await prisma.homework.create({
      data: {
        title: hwTitle,
        description: "Simple welcome activity.",
        classId: klass.id,
        teacherId: teacher.id,
        tenantId: tenant.id
      }
    });
    console.log(`Created homework for ${code}`);
  }
}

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
    await createTenantWithData("SCHOOL_A", "Sunrise Public School", "sunrise_admin", "+911234567890");
    await createTenantWithData("SCHOOL_B", "Greenfield High", "green_admin", "+919876543210");

    console.log("Seeding complete.");
  } catch (err) {
    console.error("Seed failed", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();



