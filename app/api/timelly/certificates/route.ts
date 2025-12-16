import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "parent", "student", "superadmin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  let where: any = {};
  let scope: any = {};

  // Superadmin can read all tenants; everyone else remains tenant-scoped.
  if (user.role === "superadmin") {
    where = {};
  } else {
    scope = tenantScope(user);
    where = { ...scope };
  }

  if (user.role === "parent") {
    const children = await prisma.student.findMany({
      where: { parentId: user.id, ...scope },
      select: { id: true }
    });
    where.studentId = { in: children.map((c) => c.id) };
  }

  const requests = await prisma.certificateRequest.findMany({
    where,
    include: { student: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, requests });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["parent", "student"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId, type, reason } = await req.json();
    if (!studentId || !type) {
      return NextResponse.json({ success: false, message: "studentId and type are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const student = await prisma.student.findFirst({ where: { id: Number(studentId), ...scope } });
    if (!student) {
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
    }
    if (user.role === "parent" && student.parentId && student.parentId !== user.id) {
      return NextResponse.json({ success: false, message: "Parent not linked to student" }, { status: 403 });
    }

    const request = await prisma.certificateRequest.create({
      data: {
        studentId: student.id,
        type,
        reason,
        tenantId: scope.tenantId
      }
    });

    return NextResponse.json({ success: true, request });
  } catch (err) {
    console.error("Certificate request error", err);
    return NextResponse.json({ success: false, message: "Could not submit request" }, { status: 500 });
  }
}

export async function PATCH(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { id, status, responseNote, downloadUrl } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ success: false, message: "id and status are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const existing = await prisma.certificateRequest.findFirst({
      where: { id: Number(id), ...scope }
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Not found for tenant" }, { status: 404 });
    }

    const updated = await prisma.certificateRequest.update({
      where: { id: existing.id },
      data: { status, responseNote, downloadUrl }
    });

    return NextResponse.json({ success: true, request: updated });
  } catch (err) {
    console.error("Certificate update error", err);
    return NextResponse.json({ success: false, message: "Could not update request" }, { status: 500 });
  }
}


