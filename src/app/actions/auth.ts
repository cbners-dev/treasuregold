"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { clearSession, establishSession, getCurrentUser, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { clientIp, clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/form-state";

function safeNext(value: FormDataEntryValue | null): string {
  const next = String(value ?? "");
  if (next.startsWith("/admin") && !next.startsWith("//") && !next.startsWith("/admin/login")) return next;
  return "/admin";
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  const ipLimit = rateLimit(`login-ip:${ip}`, 10, 15 * 60 * 1000);
  const accountLimit = rateLimit(`login-account:${email}`, 6, 15 * 60 * 1000);
  if (!ipLimit.ok || !accountLimit.ok) {
    return {
      status: "error",
      message: "Too many sign-in attempts. Please wait a few minutes and try again.",
    };
  }

  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) {
    return { status: "error", message: "Enter your email address and password." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const valid = user && user.active ? await verifyPassword(password, user.passwordHash) : false;

  if (!user || !valid) {
    if (user) {
      await logAudit({
        actorId: null,
        action: "auth.login_failed",
        entityType: "User",
        entityId: user.id,
        metadata: { reason: user.active ? "invalid_password" : "inactive_account" },
      });
    }
    // Deliberately generic to avoid account enumeration.
    return { status: "error", message: "Incorrect email or password." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  clearRateLimit(`login-ip:${ip}`);
  clearRateLimit(`login-account:${email}`);
  await establishSession({ id: user.id, email: user.email, name: user.name, role: user.role });
  await logAudit({
    actorId: user.id,
    action: "auth.login",
    entityType: "User",
    entityId: user.id,
  });

  redirect(next);
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await logAudit({
      actorId: user.id,
      action: "auth.logout",
      entityType: "User",
      entityId: user.id,
    });
  }
  await clearSession();
  redirect("/admin/login");
}
