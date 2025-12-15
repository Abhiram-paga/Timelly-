import { NextResponse } from "next/server";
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
    include: { class: true },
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
    const { classId, title, description, dueDate } = await req.json();
    if (!classId || !title) {
      return NextResponse.json({ success: false, message: "Class and title are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const cls = await prisma.class.findFirst({ where: { id: Number(classId), ...scope } });
    if (!cls) {
      return NextResponse.json({ success: false, message: "Invalid class" }, { status: 400 });
    }

    const created = await prisma.homework.create({
      data: {
        classId: cls.id,
        title,
        description,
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



