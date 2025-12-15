import { cookies } from "next/headers";
import { COOKIE_NAME } from "./jwt";

const baseOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/"
};

export function setAuthCookie(token) {
  cookies().set(COOKIE_NAME, token, baseOptions);
}

export function clearAuthCookie() {
  cookies().delete(COOKIE_NAME);
}

export function getAuthToken() {
  return cookies().get(COOKIE_NAME)?.value;
}



