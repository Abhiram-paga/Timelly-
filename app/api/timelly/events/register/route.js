import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["parent", "student", "teacher", "school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { eventId, studentId } = await req.json();
    if (!eventId) {
      return NextResponse.json({ success: false, message: "eventId is required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const event = await prisma.event.findFirst({ where: { id: Number(eventId), ...scope } });
    if (!event) {
      return NextResponse.json({ success: false, message: "Event not found" }, { status: 404 });
    }

    let student = null;
    if (studentId) {
      student = await prisma.student.findFirst({ where: { id: Number(studentId), ...scope } });
      if (!student) {
        return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
      }
      if (user.role === "parent" && student.parentId && student.parentId !== user.id) {
        return NextResponse.json({ success: false, message: "Parent not linked to student" }, { status: 403 });
      }
    }

    const registration = await prisma.eventRegistration.upsert({
      where: {
        eventId_studentId_parentId_tenantId: {
          eventId: event.id,
          studentId: student?.id ?? null,
          parentId: user.role === "parent" ? user.id : null,
          tenantId: scope.tenantId
        }
      },
      update: { status: "registered" },
      create: {
        eventId: event.id,
        studentId: student?.id ?? null,
        parentId: user.role === "parent" ? user.id : null,
        tenantId: scope.tenantId
      }
    });

    return NextResponse.json({ success: true, registration });
  } catch (err) {
    console.error("Event registration error", err);
    return NextResponse.json({ success: false, message: "Could not register" }, { status: 500 });
  }
}


