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
  const records = await prisma.attendance.findMany({
    where: scope,
    include: { student: true, class: true },
    orderBy: { date: "desc" },
    take: 50
  });

  return NextResponse.json({ success: true, attendance: records });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["teacher", "school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId, status, date } = await req.json();
    if (!studentId || !status) {
      return NextResponse.json({ success: false, message: "Student and status required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const student = await prisma.student.findFirst({
      where: { id: Number(studentId), ...scope },
      include: { class: true }
    });

    if (!student) {
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
    }

    const recordDate = date ? new Date(date) : new Date();

    const record = await prisma.attendance.upsert({
      where: {
        studentId_date_tenantId: {
          studentId: student.id,
          date: recordDate,
          tenantId: scope.tenantId
        }
      },
      update: { status, recordedBy: user.id },
      create: {
        studentId: student.id,
        classId: student.classId,
        status,
        date: recordDate,
        tenantId: scope.tenantId,
        recordedBy: user.id
      }
    });

    return NextResponse.json({ success: true, attendance: record });
  } catch (err) {
    console.error("Attendance error", err);
    return NextResponse.json({ success: false, message: "Could not save attendance" }, { status: 500 });
  }
}



