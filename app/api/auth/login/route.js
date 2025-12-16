import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { signAuthToken } from "@/lib/jwt";
import { setAuthCookie } from "@/lib/cookies";

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json({ success: false, message: "Username and password are required" }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { username },
      select: { id: true, username: true, passwordHash: true, role: true, tenantId: true, isOnboarded: true }
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 });
    }

    if (!user.isOnboarded || !user.passwordHash) {
      return NextResponse.json({ success: false, message: "User not onboarded. Please complete OTP flow." }, { status: 400 });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return NextResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 });
    }

    const token = signAuthToken({ userId: user.id, role: user.role, tenantId: user.tenantId });
    setAuthCookie(token);

    return NextResponse.json({ success: true, role: user.role, tenantId: user.tenantId });
  } catch (err) {
    console.error("Login error", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}



