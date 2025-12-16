import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher", "parent", "student"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const homework = await prisma.homework.findMany({
    where: scope,
    include: {
      class: true,
      _count: { select: { submissions: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, homework });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["teacher", "school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let payload: any = {};
    let file = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      payload = {
        classId: formData.get("classId"),
        title: formData.get("title"),
        description: formData.get("description"),
        dueDate: formData.get("dueDate")
      };
      const upload = formData.get("file");
      if (upload && typeof upload === "object" && upload.size > 0) {
        file = upload;
      }
    } else {
      payload = await req.json();
    }

    const { classId, title, description, dueDate } = payload;
    if (!classId || !title) {
      return NextResponse.json({ success: false, message: "Class and title are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const cls = await prisma.class.findFirst({ where: { id: Number(classId), ...scope } });
    if (!cls) {
      return NextResponse.json({ success: false, message: "Invalid class" }, { status: 400 });
    }

    let materialUrl = null;
    if (file) {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });
      const safeName = `${Date.now()}-${(file.name || "material").replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, safeName), buffer);
      materialUrl = `/uploads/${safeName}`;
    }

    const created = await prisma.homework.create({
      data: {
        classId: cls.id,
        title,
        description,
        materialUrl,
        dueDate: dueDate ? new Date(dueDate) : null,
        tenantId: scope.tenantId,
        teacherId: user.id
      }
    });

    return NextResponse.json({ success: true, homework: created });
  } catch (err) {
    console.error("Homework create error", err);
    return NextResponse.json({ success: false, message: "Could not create homework" }, { status: 500 });
  }
}



