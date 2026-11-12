"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { eventSchema } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import type { FormState } from "@/lib/form-state";

const DENIED: FormState = { status: "error", message: "You do not have permission to do that." };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function bool(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function uniqueEventSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || `event-${Date.now()}`;
  let candidate = root;
  let counter = 1;
  for (;;) {
    const existing = await prisma.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
    counter += 1;
    candidate = `${root}-${counter}`;
  }
}

function refresh(paths: string[] = []) {
  for (const path of ["/", "/events", ...paths]) revalidatePath(path);
  revalidatePath("/admin", "layout");
}

export async function saveEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("content:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = eventSchema.safeParse({
    title: text(formData, "title"),
    slug: text(formData, "slug"),
    summary: text(formData, "summary"),
    description: text(formData, "description"),
    location: text(formData, "location"),
    startsAt: text(formData, "startsAt"),
    endsAt: text(formData, "endsAt"),
    allDay: bool(formData, "allDay"),
    imageUrl: text(formData, "imageUrl"),
    imageAlt: text(formData, "imageAlt"),
    category: text(formData, "category"),
    status: text(formData, "status") || "DRAFT",
    featured: bool(formData, "featured"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the event fields.", errors: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;
  const startsAt = parseDate(data.startsAt);
  if (!startsAt) {
    return { status: "error", message: "Enter a valid start date and time.", errors: { startsAt: ["Enter a valid date and time"] } };
  }
  const endsAt = parseDate(data.endsAt);
  if (data.endsAt && !endsAt) {
    return { status: "error", message: "Enter a valid end date and time.", errors: { endsAt: ["Enter a valid date and time"] } };
  }
  if (endsAt && endsAt.getTime() < startsAt.getTime()) {
    return { status: "error", message: "The end time must be after the start time.", errors: { endsAt: ["Must be after the start"] } };
  }

  const slug = await uniqueEventSlug(data.slug || data.title, id || undefined);
  const payload = {
    title: data.title,
    slug,
    summary: data.summary ?? null,
    description: data.description ?? null,
    location: data.location ?? null,
    startsAt,
    endsAt,
    allDay: data.allDay,
    imageUrl: data.imageUrl ?? null,
    imageAlt: data.imageAlt ?? null,
    category: data.category ?? null,
    status: data.status,
    featured: data.featured,
  };

  try {
    if (id) {
      const existing = await prisma.event.findUnique({ where: { id }, select: { slug: true } });
      if (!existing) return { status: "error", message: "Event not found." };
      await prisma.event.update({ where: { id }, data: payload });
      await logAudit({
        actorId: user.id,
        action: "event.updated",
        entityType: "Event",
        entityId: id,
        metadata: { title: data.title, status: data.status },
      });
    } else {
      const created = await prisma.event.create({ data: payload });
      await logAudit({
        actorId: user.id,
        action: "event.created",
        entityType: "Event",
        entityId: created.id,
        metadata: { title: data.title, status: data.status },
      });
    }
  } catch {
    return {
      status: "error",
      message: "The event could not be saved. Please check the details and try again.",
    };
  }

  refresh([`/events/${slug}`]);
  return { status: "success", message: "Event saved.", redirectTo: "/admin/events" };
}

export async function deleteEvent(formData: FormData): Promise<void> {
  const user = await authorize("content:write");
  if (!user) return;
  const id = text(formData, "id");
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) return;
  await prisma.event.delete({ where: { id } });
  await logAudit({
    actorId: user.id,
    action: "event.deleted",
    entityType: "Event",
    entityId: id,
    metadata: { title: event.title },
  });
  refresh([`/events/${event.slug}`]);
}
