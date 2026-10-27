import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { can, type Capability } from "@/lib/constants";
import {
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
  verifySessionToken,
  type SessionUser,
} from "@/lib/session";

export type AuthUser = SessionUser & { lastLoginAt: Date | null };

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { id: true, email: true, name: true, role: true, active: true, lastLoginAt: true },
  });
  if (!user || !user.active) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    lastLoginAt: user.lastLoginAt,
  };
});

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireCapability(capability: Capability): Promise<AuthUser> {
  const user = await requireUser();
  if (!can(user.role, capability)) {
    redirect("/admin?denied=1");
  }
  return user;
}

/**
 * For server actions: returns the user when permitted, otherwise null.
 * Never rely on hidden UI for authorization — every mutation calls this.
 */
export async function authorize(capability: Capability): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return can(user.role, capability) ? user : null;
}

export async function establishSession(user: SessionUser): Promise<void> {
  const token = await createSessionToken(user);
  const store = await cookies();
  store.set({ ...sessionCookieOptions(), value: token });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.set({ ...sessionCookieOptions(), value: "", maxAge: 0 });
}
