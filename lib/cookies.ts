import { cookies } from "next/headers";
import { COOKIE_NAME } from "./jwt";

const baseOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/"
};

export function setAuthCookie(token: string): void {
  cookies().set(COOKIE_NAME, token, baseOptions);
}

export function clearAuthCookie(): void {
  cookies().delete(COOKIE_NAME);
}

export function getAuthToken(): string | undefined {
  return cookies().get(COOKIE_NAME)?.value;
}


