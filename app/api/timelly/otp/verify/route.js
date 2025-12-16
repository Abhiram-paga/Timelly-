import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { normalizeIndianNumber } from "@/lib/phone";
import { verifyOtp } from "@/lib/otpStore";

export async function POST(req) {
  try {
    const { username, otp, newPassword, purpose } = await req.json();
    if (!username || !otp) {
      return NextResponse.json({ success: false, message: "Username and OTP are required" }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { username },
      select: { id: true, phone: true, isOnboarded: true }
    });

    if (!user || !user.phone) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const parsed = normalizeIndianNumber(user.phone);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, message: parsed.error }, { status: 400 });
    }

    const result = verifyOtp(parsed.phone, otp);
    if (!result.ok) {
      return NextResponse.json({ success: false, message: result.error }, { status: 400 });
    }

    if (purpose === "onboarding" || purpose === "forgot_password") {
      if (!newPassword || newPassword.length < 6) {
        return NextResponse.json({ success: false, message: "New password must be at least 6 characters" }, { status: 400 });
      }

      const passwordHash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, isOnboarded: true }
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("OTP verify error", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}



