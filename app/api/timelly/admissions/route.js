import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { normalizeIndianNumber } from "@/lib/phone";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

// Public submit: expects multipart form with tenantCode
export async function POST(req) {
  try {
    const formData = await req.formData();
    const applicantName = formData.get("applicantName");
    const studentName = formData.get("studentName");
    const phone = formData.get("phone");
    const classPreference = formData.get("classPreference");
    const notes = formData.get("notes");
    const tenantCode = formData.get("tenantCode");
    const file = formData.get("document");

    if (!tenantCode || !applicantName || !studentName || !phone) {
      return NextResponse.json({ success: false, message: "tenantCode, applicantName, studentName, phone are required" }, { status: 400 });
    }

    const parsedPhone = normalizeIndianNumber(phone);
    if (!parsedPhone.ok) {
      return NextResponse.json({ success: false, message: parsedPhone.error }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { code: tenantCode } });
    if (!tenant) {
      return NextResponse.json({ success: false, message: "School not found" }, { status: 404 });
    }

    let documentUrl = null;
    if (file && typeof file === "object" && file.size > 0) {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });
      const safeName = `${Date.now()}-${(file.name || "doc").replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, safeName), buffer);
      documentUrl = `/uploads/${safeName}`;
    }

    const created = await prisma.admission.create({
      data: {
        applicantName,
        studentName,
        phone: parsedPhone.phone,
        classPreference,
        notes,
        documentUrl,
        tenantId: tenant.id
      }
    });

    console.log(`[ADMISSION] New application for tenant ${tenant.code} from ${parsedPhone.masked}`);
    return NextResponse.json({ success: true, applicationId: created.id, status: created.status });
  } catch (err) {
    console.error("Admission submit error", err);
    return NextResponse.json({ success: false, message: "Could not submit application" }, { status: 500 });
  }
}

// Admin list (school_admin)
export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const admissions = await prisma.admission.findMany({
    where: scope,
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ success: true, admissions });
}



