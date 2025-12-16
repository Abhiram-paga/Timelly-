// In-memory OTP store with expiry logic (no Redis required for low-end laptops)
// OTP expiry: 15 minutes (increased from 10 minutes for better UX)

interface OtpEntry {
  code: string;
  expiresAt: number;
  attempts: number;
}

const store = new Map<string, OtpEntry>();
const EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

export function sendOtp(phone: string): { expiresAt: number } {
  const code = generateCode();
  const expiresAt = Date.now() + EXPIRY_MS;
  store.set(phone, { code, expiresAt, attempts: 0 });
  console.log(`[OTP] Sending to ${phone}: ${code}`);
  return { expiresAt };
}

export function verifyOtp(phone: string, inputCode: string): { ok: boolean; error?: string } {
  const entry = store.get(phone);
  if (!entry) return { ok: false, error: "OTP not found. Please resend." };

  if (entry.attempts >= MAX_ATTEMPTS) {
    store.delete(phone);
    return { ok: false, error: "Maximum attempts exceeded. Please resend OTP." };
  }

  const now = Date.now();
  if (entry.expiresAt < now) {
    store.delete(phone);
    return { ok: false, error: "OTP expired. Please resend." };
  }

  entry.attempts += 1;
  if (entry.code !== String(inputCode)) {
    store.set(phone, entry);
    return { ok: false, error: `Invalid OTP. Attempts left: ${MAX_ATTEMPTS - entry.attempts}` };
  }

  store.delete(phone);
  return { ok: true };
}

function generateCode(): string {
  return `${Math.floor(100000 + Math.random() * 900000)}`;
}


