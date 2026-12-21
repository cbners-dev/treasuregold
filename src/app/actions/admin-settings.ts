"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { authorize, hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/form-state";
import { settingsSchema, userSchema } from "@/lib/validation";
import { ROLES } from "@/lib/constants";

const DENIED: FormState = { status: "error", message: "You do not have permission to do that." };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}
function bool(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}
function fieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  return error.flatten().fieldErrors;
}

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("settings:write");
  if (!user) return DENIED;

  const parsed = settingsSchema.safeParse({
    schoolName: text(formData, "schoolName"),
    motto: text(formData, "motto"),
    address: text(formData, "address"),
    phonePrimary: text(formData, "phonePrimary"),
    phoneSecondary: text(formData, "phoneSecondary"),
    whatsappNumber: text(formData, "whatsappNumber"),
    officialEmail: text(formData, "officialEmail"),
    openingHours: text(formData, "openingHours"),
    mapEmbedUrl: text(formData, "mapEmbedUrl"),
    facebookUrl: text(formData, "facebookUrl"),
    instagramUrl: text(formData, "instagramUrl"),
    xUrl: text(formData, "xUrl"),
    youtubeUrl: text(formData, "youtubeUrl"),
    logoUrl: text(formData, "logoUrl"),
    faviconUrl: text(formData, "faviconUrl"),
    defaultSeoTitle: text(formData, "defaultSeoTitle"),
    defaultSeoDescription: text(formData, "defaultSeoDescription"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the school settings.", errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const payload = {
    schoolName: data.schoolName,
    motto: data.motto,
    address: data.address,
    phonePrimary: data.phonePrimary,
    phoneSecondary: data.phoneSecondary ?? "",
    whatsappNumber: data.whatsappNumber,
    officialEmail: data.officialEmail ?? null,
    openingHours: data.openingHours ?? null,
    mapEmbedUrl: data.mapEmbedUrl ?? null,
    facebookUrl: data.facebookUrl ?? null,
    instagramUrl: data.instagramUrl ?? null,
    xUrl: data.xUrl ?? null,
    youtubeUrl: data.youtubeUrl ?? null,
    logoUrl: data.logoUrl ?? "/brand/tga-crest.png",
    faviconUrl: data.faviconUrl ?? null,
    defaultSeoTitle: data.defaultSeoTitle,
    defaultSeoDescription: data.defaultSeoDescription,
  };

  await prisma.schoolSettings.upsert({
    where: { id: "default" },
    create: { id: "default", ...payload },
    update: payload,
  });

  await logAudit({
    actorId: user.id,
    action: "settings.updated",
    entityType: "SchoolSettings",
    entityId: "default",
    metadata: { phonePrimary: data.phonePrimary, whatsappNumber: data.whatsappNumber },
  });

  for (const path of ["/", "/about", "/academics", "/admissions", "/life-at-school", "/news", "/contact", "/privacy"]) {
    revalidatePath(path);
  }
  revalidatePath("/admin", "layout");

  return { status: "success", message: "School settings saved and live." };
}

export async function saveUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await authorize("users:manage");
  if (!actor) return DENIED;

  const id = text(formData, "id");
  const parsed = userSchema.safeParse({
    name: text(formData, "name"),
    email: text(formData, "email").toLowerCase(),
    role: text(formData, "role") || ROLES.EDITOR,
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the staff account fields.", errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const active = bool(formData, "active");

  if (id) {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return { status: "error", message: "Staff account not found." };

    if (id === actor.id && (!active || data.role !== ROLES.SUPER_ADMIN)) {
      return { status: "error", message: "You cannot remove your own super admin access or deactivate yourself." };
    }

    if (existing.role === ROLES.SUPER_ADMIN && (data.role !== ROLES.SUPER_ADMIN || !active)) {
      const remaining = await prisma.user.count({
        where: { role: ROLES.SUPER_ADMIN, active: true, id: { not: id } },
      });
      if (remaining === 0) {
        return { status: "error", message: "At least one active super admin must remain." };
      }
    }

    const duplicate = await prisma.user.findFirst({ where: { email: data.email, id: { not: id } } });
    if (duplicate) return { status: "error", message: "Another account already uses that email." };

    await prisma.user.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        active,
        ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}),
      },
    });

    await logAudit({
      actorId: actor.id,
      action: "user.updated",
      entityType: "User",
      entityId: id,
      metadata: { role: data.role, active, passwordReset: Boolean(data.password) },
    });
  } else {
    if (!data.password) {
      return { status: "error", message: "A password of at least 10 characters is required for new staff." };
    }
    const duplicate = await prisma.user.findUnique({ where: { email: data.email } });
    if (duplicate) return { status: "error", message: "An account with that email already exists." };

    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        active,
        passwordHash: await hashPassword(data.password),
      },
    });
    await logAudit({
      actorId: actor.id,
      action: "user.created",
      entityType: "User",
      entityId: created.id,
      metadata: { role: data.role },
    });
  }

  revalidatePath("/admin/users");
  return { status: "success", message: "Staff account saved.", redirectTo: "/admin/users" };
}

export async function toggleUserActive(formData: FormData): Promise<void> {
  const actor = await authorize("users:manage");
  if (!actor) return;
  const id = text(formData, "id");
  if (id === actor.id) return;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return;

  if (user.role === ROLES.SUPER_ADMIN && user.active) {
    const remaining = await prisma.user.count({
      where: { role: ROLES.SUPER_ADMIN, active: true, id: { not: id } },
    });
    if (remaining === 0) return;
  }

  await prisma.user.update({ where: { id }, data: { active: !user.active } });
  await logAudit({
    actorId: actor.id,
    action: user.active ? "user.disabled" : "user.enabled",
    entityType: "User",
    entityId: id,
  });
  revalidatePath("/admin/users");
}
