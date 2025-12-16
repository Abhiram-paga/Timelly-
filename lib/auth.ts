import { getAuthToken } from "./cookies";
import { verifyAuthToken, AuthTokenPayload } from "./jwt";
import { prisma } from "./prisma";

export interface SessionUser extends AuthTokenPayload {
  id: number;
  username: string;
  role: string;
  tenantId: number | null;
  isOnboarded: boolean;
}

// Reads the HTTP-only cookie, validates JWT, and loads the user record.
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = getAuthToken();
  if (!token) return null;

  const payload = verifyAuthToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      username: true,
      role: true,
      tenantId: true,
      isOnboarded: true
    }
  });

  return user ? { ...payload, ...user } : null;
}

export function assertRole(user: SessionUser | null, allowedRoles: string[] = []): void {
  if (!user) throw new Error("unauthorized");
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    throw new Error("forbidden");
  }
}

export function tenantScope(user: SessionUser | null): { tenantId: number } {
  if (!user) throw new Error("unauthorized");
  if (!user.tenantId) {
    throw new Error("tenant-missing");
  }
  return { tenantId: user.tenantId };
}


