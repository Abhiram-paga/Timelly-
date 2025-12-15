import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET(_req, { params }) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher", "parent"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const student = await prisma.student.findFirst({
    where: { id: Number(params.id), ...scope },
    include: { class: true, tenant: true }
  });

  if (!student) {
    return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
  }

  const attendance = await prisma.attendance.findMany({
    where: { studentId: student.id, ...scope }
  });
  const marks = await prisma.marks.findMany({
    where: { studentId: student.id, ...scope }
  });

  const doc = new PDFDocument();
  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));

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
  await new Promise((resolve) => doc.on("end", resolve));
  const pdfBuffer = Buffer.concat(chunks);

  return new NextResponse(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="student-${student.id}-report.pdf"`
    }
  });
}



