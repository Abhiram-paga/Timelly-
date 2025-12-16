import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["student", "parent"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const homeworkId = formData.get("homeworkId");
    const studentId = formData.get("studentId");
    const comment = formData.get("comment");
    const upload = formData.get("file");

    if (!homeworkId || !studentId) {
      return NextResponse.json({ success: false, message: "homeworkId and studentId are required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    const student = await prisma.student.findFirst({
      where: { id: Number(studentId), ...scope }
    });
    if (!student) {
      return NextResponse.json({ success: false, message: "Student not found" }, { status: 404 });
    }
    if (user.role === "parent" && student.parentId && student.parentId !== user.id) {
      return NextResponse.json({ success: false, message: "You are not linked to this student" }, { status: 403 });
    }

    const hw = await prisma.homework.findFirst({
      where: { id: Number(homeworkId), ...scope }
    });
    if (!hw) {
      return NextResponse.json({ success: false, message: "Homework not found" }, { status: 404 });
    }

    let fileUrl = null;
    if (upload && typeof upload === "object" && upload.size > 0) {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });
      const safeName = `${Date.now()}-${(upload.name || "submission").replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const buffer = Buffer.from(await upload.arrayBuffer());
      await writeFile(path.join(uploadDir, safeName), buffer);
      fileUrl = `/uploads/${safeName}`;
    }

    const submission = await prisma.homeworkSubmission.upsert({
      where: {
        homeworkId_studentId_tenantId: {
          homeworkId: Number(homeworkId),
          studentId: Number(studentId),
          tenantId: scope.tenantId
        }
      },
      update: {
        comment,
        fileUrl,
        status: "submitted",
        submittedBy: user.id
      },
      create: {
        homeworkId: Number(homeworkId),
        studentId: Number(studentId),
        comment,
        fileUrl,
        tenantId: scope.tenantId,
        submittedBy: user.id
      }
    });

    return NextResponse.json({ success: true, submission });
  } catch (err) {
    console.error("Homework submit error", err);
    return NextResponse.json({ success: false, message: "Could not submit homework" }, { status: 500 });
  }
}




