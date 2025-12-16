import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["parent"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { invoiceId, amount, mode, reference } = await req.json();
    if (!invoiceId || amount === undefined || !mode) {
      return NextResponse.json({ success: false, message: "invoiceId, amount, mode are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const invoice = await prisma.feeInvoice.findFirst({
      where: { id: Number(invoiceId), ...scope },
      include: { student: true }
    });
    if (!invoice) {
      return NextResponse.json({ success: false, message: "Invoice not found" }, { status: 404 });
    }
    const allowedStudent = await prisma.student.findFirst({
      where: { id: invoice.studentId, parentId: user.id, ...scope }
    });
    if (!allowedStudent) {
      return NextResponse.json({ success: false, message: "You are not allowed to pay this invoice" }, { status: 403 });
    }

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.feePayment.create({
        data: {
          invoiceId: invoice.id,
          amount: Number(amount),
          mode,
          reference,
          tenantId: scope.tenantId
        }
      });

      const newStatus = Number(amount) >= invoice.amount ? "paid" : invoice.status;
      await tx.feeInvoice.update({
        where: { id: invoice.id },
        data: { status: newStatus, paymentMode: mode, paidAt: new Date() }
      });

      return created;
    });

    return NextResponse.json({ success: true, payment });
  } catch (err) {
    console.error("Payment error", err);
    return NextResponse.json({ success: false, message: "Could not record payment" }, { status: 500 });
  }
}




