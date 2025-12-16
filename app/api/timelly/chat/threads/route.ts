import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

// List or create parent-teacher chat threads (username-based).
export async function GET(): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    assertRole(user, ["parent", "teacher", "school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const threads = await prisma.chatThread.findMany({
    where: {
      ...scope,
      OR: [
        { parentId: user.id },
        { teacherId: user.id },
        ...(user.role === "school_admin" ? [{ tenantId: scope.tenantId }] : [])
      ]
    },
    include: {
      parent: { select: { id: true, username: true, role: true } },
      teacher: { select: { id: true, username: true, role: true } },
      messages: { select: { id: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, threads });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    assertRole(user, ["parent", "teacher"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { parentUsername, teacherUsername } = body;
    const scope = tenantScope(user);

    // Username-based chat: find users by username instead of ID
    if (!parentUsername || !teacherUsername) {
      return NextResponse.json(
        { success: false, message: "parentUsername and teacherUsername are required" },
        { status: 400 }
      );
    }

    // Find parent and teacher by username within the same tenant
    const parent = await prisma.user.findFirst({
      where: { username: parentUsername, role: "parent", ...scope }
    });
    const teacher = await prisma.user.findFirst({
      where: { username: teacherUsername, role: "teacher", ...scope }
    });

    if (!parent || !teacher) {
      return NextResponse.json({ success: false, message: "Invalid participants" }, { status: 400 });
    }

    // Ensure user can only create threads for themselves
    if (user.role === "parent" && user.id !== parent.id) {
      return NextResponse.json(
        { success: false, message: "Parents can only open their own thread" },
        { status: 403 }
      );
    }
    if (user.role === "teacher" && user.id !== teacher.id) {
      return NextResponse.json(
        { success: false, message: "Teachers can only open their own thread" },
        { status: 403 }
      );
    }

    // Verify parent has children in teacher's classes (tenant isolation)
    if (user.role === "parent") {
      const parentStudents = await prisma.student.findMany({
        where: { parentId: parent.id, ...scope },
        include: { class: { include: { teacher: true } } }
      });
      const hasValidConnection = parentStudents.some(
        (s) => s.class.teacherId === teacher.id
      );
      if (!hasValidConnection) {
        return NextResponse.json(
          { success: false, message: "No student connection found with this teacher" },
          { status: 403 }
        );
      }
    }

    const thread = await prisma.chatThread.upsert({
      where: {
        tenantId_parentId_teacherId: {
          tenantId: scope.tenantId,
          parentId: parent.id,
          teacherId: teacher.id
        }
      },
      update: {},
      create: {
        tenantId: scope.tenantId,
        parentId: parent.id,
        teacherId: teacher.id
      }
    });

    return NextResponse.json({ success: true, thread });
  } catch (err) {
    console.error("Chat thread error", err);
    return NextResponse.json({ success: false, message: "Could not create thread" }, { status: 500 });
  }
}


