import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";
import { normalizeIndianNumber } from "@/lib/phone";

export async function GET(): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    // Allow school_admin, parent, and teacher to view parents list (for chat selection)
    assertRole(user, ["school_admin", "parent", "teacher"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const parents = await prisma.user.findMany({
    where: { role: "parent", ...scope },
    select: { id: true, username: true, phone: true, isOnboarded: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, parents });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { username, phone, studentId } = body;
    if (!username || !phone) {
      return NextResponse.json({ success: false, message: "Username and phone are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const parsedPhone = normalizeIndianNumber(phone);
    if (!parsedPhone.ok) {
      return NextResponse.json({ success: false, message: parsedPhone.error }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { username, ...scope }
    });
    if (existing) {
      return NextResponse.json({ success: false, message: "Username already exists in this school" }, { status: 400 });
    }

    const parent = await prisma.user.create({
      data: {
        username,
        phone: parsedPhone.phone,
        role: "parent",
        tenantId: scope.tenantId,
        isOnboarded: false
      }
    });

    if (studentId) {
      const student = await prisma.student.findFirst({
        where: { id: Number(studentId), ...scope }
      });
      if (!student) {
        return NextResponse.json({ success: false, message: "Student not found for tenant" }, { status: 400 });
      }
      await prisma.student.update({
        where: { id: student.id },
        data: { parentId: parent.id }
      });
    }

    return NextResponse.json({
      success: true,
      parent: { id: parent.id, username: parent.username },
      maskedPhone: parsedPhone.masked
    });
  } catch (err) {
    console.error("Parent create error", err);
    return NextResponse.json({ success: false, message: "Could not create parent" }, { status: 500 });
  }
}


