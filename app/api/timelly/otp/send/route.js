import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeIndianNumber } from "@/lib/phone";
import { sendOtp } from "@/lib/otpStore";

export async function POST(req) {
  try {
    const { username } = await req.json();
    if (!username) {
      return NextResponse.json({ success: false, message: "Username is required" }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { username },
      select: { phone: true }
    });

    if (!user || !user.phone) {
      return NextResponse.json({ success: false, message: "User not found or phone missing" }, { status: 404 });
    }

    const parsed = normalizeIndianNumber(user.phone);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, message: parsed.error }, { status: 400 });
    }

    const result = sendOtp(parsed.phone);
    return NextResponse.json({
      success: true,
      message: "OTP sent (mock SMS printed on server).",
      maskedPhone: parsed.masked,
      expiresAt: result.expiresAt
    });
  } catch (err) {
    console.error("OTP send error", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}



