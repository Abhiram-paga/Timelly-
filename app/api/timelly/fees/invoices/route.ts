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

  // Superadmin can view all invoices across tenants, others stay tenant-scoped.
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

  const invoices = await prisma.feeInvoice.findMany({
    where,
    include: { student: true, payments: true },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, invoices });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId, amount, description, dueDate } = await req.json();
    if (!studentId || amount === undefined) {
      return NextResponse.json({ success: false, message: "studentId and amount are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const student = await prisma.student.findFirst({ where: { id: Number(studentId), ...scope } });
    if (!student) {
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
    }

    const invoice = await prisma.feeInvoice.create({
      data: {
        studentId: student.id,
        amount: Number(amount),
        description,
        dueDate: dueDate ? new Date(dueDate) : null,
        tenantId: scope.tenantId
      }
    });

    return NextResponse.json({ success: true, invoice });
  } catch (err) {
    console.error("Invoice create error", err);
    return NextResponse.json({ success: false, message: "Could not create invoice" }, { status: 500 });
  }
}


