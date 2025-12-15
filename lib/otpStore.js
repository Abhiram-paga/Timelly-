const store = new Map();
const EXPIRY_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function sendOtp(phone) {
  const code = generateCode();
  const expiresAt = Date.now() + EXPIRY_MS;
  store.set(phone, { code, expiresAt, attempts: 0 });
  console.log(`[OTP] Sending to ${phone}: ${code}`);
  return { expiresAt };
}

export function verifyOtp(phone, inputCode) {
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

function generateCode() {
  return `${Math.floor(100000 + Math.random() * 900000)}`;
}



