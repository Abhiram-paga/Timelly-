import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, assertRole, tenantScope } from "@/lib/auth";

// Returns aggregated attendance for a class/month.
export async function GET(req) {
  const user = await getSessionUser();
  try {
    assertRole(user, ["school_admin", "teacher", "parent"]);
  } catch {
    return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const classId = searchParams.get("classId");
  const month = searchParams.get("month"); // format: YYYY-MM

  if (!classId) {
    return NextResponse.json({ success: false, message: "classId is required" }, { status: 400 });
  }

  const scope = tenantScope(user);
  const classRecord = await prisma.class.findFirst({
    where: { id: Number(classId), ...scope }
  });
  if (!classRecord) {
    return NextResponse.json({ success: false, message: "Class not found" }, { status: 404 });
  }

  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth(), 1);
  if (month) {
    const [y, m] = month.split("-").map((n) => Number(n));
    if (y && m) start = new Date(y, m - 1, 1);
  }
  const end = new Date(start);
  end.setMonth(start.getMonth() + 1);

  const records = await prisma.attendance.findMany({
    where: {
      classId: Number(classId),
      ...scope,
      date: { gte: start, lt: end }
    }
  });

  const summary = {
    present: 0,
    absent: 0,
    byDay: {}
  };

  records.forEach((r) => {
    if (r.status === "PRESENT") summary.present += 1;
    if (r.status === "ABSENT") summary.absent += 1;
    const dayKey = new Date(r.date).toISOString().slice(0, 10);
    if (!summary.byDay[dayKey]) summary.byDay[dayKey] = { present: 0, absent: 0 };
    if (r.status === "PRESENT") summary.byDay[dayKey].present += 1;
    if (r.status === "ABSENT") summary.byDay[dayKey].absent += 1;
  });

  return NextResponse.json({ success: true, summary, window: { start, end } });
}




