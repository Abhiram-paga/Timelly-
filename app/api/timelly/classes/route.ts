import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const classes = await prisma.class.findMany({
    where: scope,
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, classes });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { name, section } = await req.json();
    if (!name) {
      return NextResponse.json({ success: false, message: "Class name is required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const created = await prisma.class.create({
      data: { name, section, ...scope }
    });

    return NextResponse.json({ success: true, class: created });
  } catch (err) {
    console.error("Class create error", err);
    return NextResponse.json({ success: false, message: "Could not create class" }, { status: 500 });
  }
}



