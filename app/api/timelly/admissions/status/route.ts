import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeIndianNumber } from "@/lib/phone";

// Public status check by applicationId + phone.
export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("applicationId");
  const phone = searchParams.get("phone");

  if (!id || !phone) {
    return NextResponse.json({ success: false, message: "applicationId and phone are required" }, { status: 400 });
  }

  const parsed = normalizeIndianNumber(phone);
  if (!parsed.ok) {
    return NextResponse.json({ success: false, message: parsed.error }, { status: 400 });
  }

  const admission = await prisma.admission.findFirst({
    where: { id: Number(id), phone: parsed.phone }
  });

  if (!admission) {
    return NextResponse.json({ success: false, message: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    status: admission.status,
    submittedAt: admission.createdAt
  });
}




