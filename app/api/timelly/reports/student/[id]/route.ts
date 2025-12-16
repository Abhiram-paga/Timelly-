import { NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope, SessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher", "parent"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const student = await prisma.student.findFirst({
    where: { id: Number(params.id), ...scope },
    include: { class: true, tenant: true, parent: true }
  });

  if (!student) {
    return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
  }

  // Parents may only download reports for their own linked child.
  if (user.role === "parent" && student.parentId && student.parentId !== user.id) {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const attendance = await prisma.attendance.findMany({
    where: { studentId: student.id, ...scope }
  });
  const marks = await prisma.marks.findMany({
    where: { studentId: student.id, ...scope }
  });

  // Create PDF with explicit font handling to avoid font file errors
  let pdfBuffer: Buffer;
  try {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 50, bottom: 50, left: 50, right: 50 }
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));

    // Use built-in fonts (Helvetica is default, but we can specify explicitly)
    doc.font("Helvetica");
    doc.fontSize(18).text("Timelly - Student Report", { align: "center" });
    doc.moveDown();
    doc.fontSize(12).text(`School: ${student.tenant.name}`);
    doc.text(`Student: ${student.firstName} ${student.lastName || ""}`.trim());
    doc.text(`Class: ${student.class.name}${student.class.section ? ` - ${student.class.section}` : ""}`);
    doc.moveDown();

    const present = attendance.filter((a) => a.status === "PRESENT").length;
    const absent = attendance.filter((a) => a.status === "ABSENT").length;
    doc.fontSize(14).text("Attendance Summary");
    doc.fontSize(12).text(`Present: ${present}`);
    doc.text(`Absent: ${absent}`);
    doc.moveDown();

    doc.fontSize(14).text("Marks Summary");
    marks.forEach((m) => {
      doc.fontSize(12).text(`${m.subject}: ${m.score}/${m.total}`);
    });

    doc.end();
    await new Promise<void>((resolve) => {
      doc.on("end", () => resolve());
    });
    pdfBuffer = Buffer.concat(chunks);
  } catch (error) {
    console.error("PDF generation error", error);
    return NextResponse.json({ success: false, message: "Failed to generate PDF" }, { status: 500 });
  }

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="student-${student.id}-report.pdf"`
    }
  });
}


