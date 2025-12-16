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
  const events = await prisma.event.findMany({
    where: scope,
    orderBy: { date: "asc" }
  });

  return NextResponse.json({ success: true, events });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { title, description, date, location, capacity } = await req.json();
    if (!title || !date) {
      return NextResponse.json({ success: false, message: "Title and date are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const event = await prisma.event.create({
      data: {
        title,
        description,
        date: new Date(date),
        location,
        capacity: capacity ? Number(capacity) : null,
        tenantId: scope.tenantId
      }
    });

    return NextResponse.json({ success: true, event });
  } catch (err) {
    console.error("Event create error", err);
    return NextResponse.json({ success: false, message: "Could not create event" }, { status: 500 });
  }
}




