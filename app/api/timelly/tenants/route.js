import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole } from "@/lib/auth";
import { normalizeIndianNumber } from "@/lib/phone";

export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["superadmin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, code: true, createdAt: true }
  });

  return NextResponse.json({ success: true, tenants });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["superadmin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const { name, code, adminUsername, adminPhone } = await req.json();
    if (!name || !code || !adminUsername || !adminPhone) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    const parsedPhone = normalizeIndianNumber(adminPhone);
    if (!parsedPhone.ok) {
      return NextResponse.json({ success: false, message: parsedPhone.error }, { status: 400 });
    }

    const tenant = await prisma.$transaction(async (tx) => {
      const createdTenant = await tx.tenant.create({
        data: { name, code }
      });

      await tx.user.create({
        data: {
          username: adminUsername,
          phone: parsedPhone.phone,
          role: "school_admin",
          tenantId: createdTenant.id,
          isOnboarded: false
        }
      });

      return createdTenant;
    });

    return NextResponse.json({
      success: true,
      tenant: { id: tenant.id, name: tenant.name, code: tenant.code },
      maskedPhone: parsedPhone.masked
    });
  } catch (err) {
    console.error("Tenant create error", err);
    return NextResponse.json({ success: false, message: "Could not create tenant" }, { status: 500 });
  }
}



