import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher", "parent", "student"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const scope = tenantScope(user);
  const news = await prisma.news.findMany({
    where: scope,
    orderBy: { createdAt: "desc" },
    take: 20
  });

  return NextResponse.json({ success: true, news });
}

export async function POST(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const headline = formData.get("headline");
    const content = formData.get("content");
    const file = formData.get("image");

    if (!headline) {
      return NextResponse.json({ success: false, message: "Headline is required" }, { status: 400 });
    }

    const scope = tenantScope(user);
    let imageUrl = null;

    if (file && typeof file === "object" && file.size > 0) {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await mkdir(uploadDir, { recursive: true });
      const safeName = `${Date.now()}-${(file.name || "upload").replace(/[^a-zA-Z0-9.-]/g, "")}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(path.join(uploadDir, safeName), buffer);
      imageUrl = `/uploads/${safeName}`;
    }

    const created = await prisma.news.create({
      data: {
        headline,
        content,
        imageUrl,
        authorId: user.id,
        ...scope
      }
    });

    return NextResponse.json({ success: true, news: created });
  } catch (err) {
    console.error("News create error", err);
    return NextResponse.json({ success: false, message: "Could not post news" }, { status: 500 });
  }
}



