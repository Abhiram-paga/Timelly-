import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/cookies";

export async function POST() {
  clearAuthCookie();
  return NextResponse.json({ success: true });
}



