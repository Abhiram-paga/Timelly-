import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher", "parent"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const students = await prisma.student.findMany({
    where: user.role === "parent" ? { ...scope, parentId: user.id } : scope,
    include: { class: true, parent: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, students });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { firstName, lastName, rollNumber, classId, parentId } = await req.json();
    if (!firstName || !classId) {
      return NextResponse.json({ success: false, message: "Student name and class are required" }, { status: 400 });
    }

    const scope = tenantScope(user);

    const classExists = await prisma.class.findFirst({
      where: { id: Number(classId), ...scope }
    });
    if (!classExists) {
      return NextResponse.json({ success: false, message: "Invalid class for tenant" }, { status: 400 });
    }

    let parent = null;
    if (parentId) {
      parent = await prisma.user.findFirst({
        where: { id: Number(parentId), role: "parent", ...scope }
      });
      if (!parent) {
        return NextResponse.json({ success: false, message: "Invalid parent for tenant" }, { status: 400 });
      }
    }

    const created = await prisma.student.create({
      data: {
        firstName,
        lastName,
        rollNumber,
        classId: classExists.id,
        parentId: parent?.id || null,
        ...scope
      }
    });

    return NextResponse.json({ success: true, student: created });
  } catch (err) {
    console.error("Student create error", err);
    return NextResponse.json({ success: false, message: "Could not create student" }, { status: 500 });
  }
}

