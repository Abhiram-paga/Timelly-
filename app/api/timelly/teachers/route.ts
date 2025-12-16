import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";
import { normalizeIndianNumber } from "@/lib/phone";

export async function GET(): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    // Allow school_admin, parent, and teacher to view teachers list (for chat selection)
    assertRole(user, ["school_admin", "parent", "teacher"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const teachers = await prisma.user.findMany({
    where: { role: "teacher", ...scope },
    select: { id: true, username: true, phone: true, isOnboarded: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, teachers });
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
    const { username, phone, classId } = body;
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

    let cls = null;
    if (classId) {
      cls = await prisma.class.findFirst({
        where: { id: Number(classId), ...scope }
      });
      if (!cls) {
        return NextResponse.json({ success: false, message: "Invalid class for tenant" }, { status: 400 });
      }
    }

    const teacher = await prisma.user.create({
      data: {
        username,
        phone: parsedPhone.phone,
        role: "teacher",
        tenantId: scope.tenantId,
        isOnboarded: false
      }
    });

    if (cls) {
      await prisma.class.update({
        where: { id: cls.id },
        data: { teacherId: teacher.id }
      });
    }

    return NextResponse.json({
      success: true,
      teacher: { id: teacher.id, username: teacher.username },
      maskedPhone: parsedPhone.masked
    });
  } catch (err) {
    console.error("Teacher create error", err);
    return NextResponse.json({ success: false, message: "Could not create teacher" }, { status: 500 });
  }
}


