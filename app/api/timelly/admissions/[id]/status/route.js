import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function PATCH(req, { params }) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { status } = await req.json();
    if (!["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ success: false, message: "Invalid status" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const updated = await prisma.admission.update({
      where: { id: Number(params.id) },
      data: { status },
      include: { tenant: true }
    });

    if (updated.tenantId !== scope.tenantId) {
      return NextResponse.json({ success: false, message: "Not found for tenant" }, { status: 404 });
    }

    console.log(`[ADMISSION] Status update: ${updated.id} -> ${status}`);
    return NextResponse.json({ success: true, admission: { id: updated.id, status: updated.status } });
  } catch (err) {
    console.error("Admission status error", err);
    return NextResponse.json({ success: false, message: "Could not update status" }, { status: 500 });
  }
}



