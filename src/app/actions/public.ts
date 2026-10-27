"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { admissionEnquirySchema, contactMessageSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { sendEnquiryNotification } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/form-state";

function normalisePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("234")) return `0${digits.slice(3)}`;
  return digits;
}

function looksSpammy(message: string | undefined): boolean {
  if (!message) return false;
  const links = (message.match(/https?:\/\//gi) ?? []).length;
  return links > 2;
}

export async function submitAdmissionEnquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);

  const limit = rateLimit(`enquiry:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return {
      status: "error",
      message: `Too many enquiries from this connection. Please try again in ${Math.ceil(limit.retryAfter / 60)} minute(s) or call the school directly.`,
    };
  }

  const raw = {
    parentName: String(formData.get("parentName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    childName: String(formData.get("childName") ?? ""),
    programmeOfInterest: String(formData.get("programmeOfInterest") ?? ""),
    preferredContactMethod: String(formData.get("preferredContactMethod") ?? "call"),
    message: String(formData.get("message") ?? ""),
    consent: formData.get("consent") === "on" || formData.get("consent") === "true",
    website: String(formData.get("website") ?? ""),
  };

  // Honeypot: pretend success to bots, never persist.
  if (raw.website) {
    return { status: "success", message: "Thank you — your enquiry has been received." };
  }

  const parsed = admissionEnquirySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  const spam = looksSpammy(data.message);

  const enquiry = await prisma.admissionEnquiry.create({
    data: {
      parentName: data.parentName,
      phone: normalisePhone(data.phone),
      email: data.email ?? null,
      childName: data.childName ?? null,
      programmeOfInterest: data.programmeOfInterest,
      preferredContactMethod: data.preferredContactMethod,
      message: data.message ?? null,
      consentAt: new Date(),
      status: spam ? "SPAM" : "NEW",
      spamScore: spam ? 1 : 0,
    },
  });

  await logAudit({
    action: "enquiry.created",
    entityType: "AdmissionEnquiry",
    entityId: enquiry.id,
    metadata: { programme: data.programmeOfInterest, source: "public-form" },
  });

  if (!spam) {
    await sendEnquiryNotification({
      parentName: data.parentName,
      phone: normalisePhone(data.phone),
      programmeOfInterest: data.programmeOfInterest,
      preferredContactMethod: data.preferredContactMethod,
      message: data.message ?? null,
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  return {
    status: "success",
    message:
      "Thank you — your enquiry has been received. A member of the school team will contact you using your preferred method. For urgent matters, please call the school directly.",
  };
}

export async function submitContactMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);

  const limit = rateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return {
      status: "error",
      message: `Too many messages from this connection. Please try again in ${Math.ceil(limit.retryAfter / 60)} minute(s).`,
    };
  }

  const raw = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
    consent: formData.get("consent") === "on" || formData.get("consent") === "true",
    website: String(formData.get("website") ?? ""),
  };

  if (raw.website) {
    return { status: "success", message: "Thank you — your message has been received." };
  }

  const parsed = contactMessageSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  await prisma.contactMessage.create({
    data: {
      name: data.name,
      email: data.email ?? null,
      phone: data.phone ? normalisePhone(data.phone) : null,
      subject: data.subject ?? null,
      message: data.message,
      consentAt: new Date(),
      status: looksSpammy(data.message) ? "SPAM" : "NEW",
    },
  });

  await logAudit({
    action: "contact_message.created",
    entityType: "ContactMessage",
    metadata: { subject: data.subject ?? "(none)" },
  });

  revalidatePath("/admin/messages");

  return {
    status: "success",
    message: "Thank you — your message has been received. The school team will respond as soon as possible.",
  };
}
