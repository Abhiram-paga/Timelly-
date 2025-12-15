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
  const marks = await prisma.marks.findMany({
    where: scope,
    include: { student: true, class: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, marks });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["teacher", "school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId, subject, score, total } = await req.json();
    if (!studentId || !subject || score === undefined || total === undefined) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const student = await prisma.student.findFirst({
      where: { id: Number(studentId), ...scope },
      include: { class: true }
    });
    if (!student) {
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
    }

    const created = await prisma.marks.create({
      data: {
        subject,
        score: Number(score),
        total: Number(total),
        studentId: student.id,
        classId: student.classId,
        tenantId: scope.tenantId
      }
    });

    return NextResponse.json({ success: true, marks: created });
  } catch (err) {
    console.error("Marks create error", err);
    return NextResponse.json({ success: false, message: "Could not save marks" }, { status: 500 });
  }
}



