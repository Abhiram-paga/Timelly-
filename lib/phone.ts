import { parsePhoneNumberFromString } from "libphonenumber-js";

interface PhoneResult {
  ok: boolean;
  phone?: string;
  masked?: string;
  error?: string;
}

export function normalizeIndianNumber(input: string | null | undefined): PhoneResult {
  if (!input) return { ok: false, error: "Phone is required" };
  const trimmed = input.trim();
  const candidate = trimmed.startsWith("+") ? trimmed : `+91${trimmed.replace(/^0+/, "")}`;

  const parsed = parsePhoneNumberFromString(candidate, "IN");
  if (!parsed || !parsed.isValid() || parsed.country !== "IN") {
    return { ok: false, error: "Invalid Indian mobile number" };
  }

  const phoneE164 = parsed.number;
  return { ok: true, phone: phoneE164, masked: maskPhone(parsed.number) };
}

function maskPhone(phoneE164: string): string {
  const last4 = phoneE164.slice(-4);
  return `+91-XXXXX-${last4}`;
}


