import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    assertRole(user, ["parent", "teacher", "school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const threadId = searchParams.get("threadId");
  if (!threadId) {
    return NextResponse.json({ success: false, message: "threadId is required" }, { status: 400 });
  }

  const scope = tenantScope(user);
  const thread = await prisma.chatThread.findFirst({
    where: { id: Number(threadId), ...scope }
  });

  if (!thread) {
    return NextResponse.json({ success: false, message: "Thread not found" }, { status: 404 });
  }
  if (user.role !== "school_admin" && thread.parentId !== user.id && thread.teacherId !== user.id) {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.chatMessage.findMany({
    where: { threadId: thread.id, ...scope },
    include: { sender: { select: { id: true, username: true, role: true } } },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({ success: true, messages });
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
    const { threadId, body: messageBody } = body;
    if (!threadId || !messageBody) {
      return NextResponse.json({ success: false, message: "threadId and body are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const thread = await prisma.chatThread.findFirst({
      where: { id: Number(threadId), ...scope }
    });
    if (!thread) {
      return NextResponse.json({ success: false, message: "Thread not found" }, { status: 404 });
    }
    if (thread.parentId !== user.id && thread.teacherId !== user.id) {
      return NextResponse.json({ success: false, message: "Not allowed to post to this thread" }, { status: 403 });
    }

    const message = await prisma.chatMessage.create({
        data: {
          threadId: thread.id,
          senderId: user.id,
          body: messageBody,
          tenantId: scope.tenantId
        },
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              role: true
            }
          }
        }
      });
      
      return NextResponse.json({ success: true, message });
      
  } catch (err) {
    console.error("Chat message error", err);
    return NextResponse.json({ success: false, message: "Could not send message" }, { status: 500 });
  }
}


