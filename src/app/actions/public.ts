"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { admissionApplicationSchema, admissionEnquirySchema, contactMessageSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { sendApplicationNotification, sendEnquiryNotification } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { generateApplicationReference } from "@/lib/applications";
import {
  APPLICATION_MAX_FILE_BYTES,
  APPLICATION_MAX_FILES,
  APPLICATION_MAX_TOTAL_BYTES,
  deleteApplicationDirectory,
  saveApplicationDocument,
} from "@/lib/media";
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

/* --------------------------- Online application -------------------------- */

const DOCUMENT_FIELDS = [
  { field: "birthCertificate", label: "Birth certificate or age declaration" },
  { field: "reportCard", label: "Most recent report card" },
  { field: "otherDocument", label: "Other supporting document" },
] as const;

function parseDateOnly(value: string): Date | null {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== value) return null;
  return date;
}

export async function submitAdmissionApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const requestHeaders = await headers();
  const ip = clientIp(requestHeaders);

  const limit = rateLimit(`application:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return {
      status: "error",
      message: `Too many applications from this connection. Please try again in ${Math.ceil(limit.retryAfter / 60)} minute(s) or call the school directly.`,
    };
  }

  const raw = {
    parentName: String(formData.get("parentName") ?? ""),
    relationship: String(formData.get("relationship") ?? "Parent"),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    preferredContactMethod: String(formData.get("preferredContactMethod") ?? "call"),
    childName: String(formData.get("childName") ?? ""),
    childDateOfBirth: String(formData.get("childDateOfBirth") ?? ""),
    childGender: String(formData.get("childGender") ?? "") || undefined,
    programmeOfInterest: String(formData.get("programmeOfInterest") ?? ""),
    previousSchool: String(formData.get("previousSchool") ?? ""),
    currentClass: String(formData.get("currentClass") ?? ""),
    medicalNotes: String(formData.get("medicalNotes") ?? ""),
    additionalNotes: String(formData.get("additionalNotes") ?? ""),
    consent: formData.get("consent") === "on" || formData.get("consent") === "true",
    website: String(formData.get("website") ?? ""),
  };

  // Honeypot: pretend success to bots, never persist.
  if (raw.website) {
    return { status: "success", message: "Thank you — your application has been received." };
  }

  const parsed = admissionApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;

  const dateOfBirth = parseDateOnly(data.childDateOfBirth ?? "");
  if (data.childDateOfBirth && !dateOfBirth) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      errors: { childDateOfBirth: ["Enter the date of birth as YYYY-MM-DD"] },
    };
  }
  if (dateOfBirth) {
    const now = Date.now();
    if (dateOfBirth.getTime() > now) {
      return {
        status: "error",
        message: "Please check the highlighted fields and try again.",
        errors: { childDateOfBirth: ["Date of birth cannot be in the future"] },
      };
    }
    if (now - dateOfBirth.getTime() > 25 * 365 * 24 * 60 * 60 * 1000) {
      return {
        status: "error",
        message: "Please check the highlighted fields and try again.",
        errors: { childDateOfBirth: ["Check the date of birth — it looks too far in the past"] },
      };
    }
  }

  const files: Array<{ file: File; label: string }> = [];
  for (const entry of DOCUMENT_FIELDS) {
    const value = formData.get(entry.field);
    if (value instanceof File && value.size > 0) {
      if (value.size > APPLICATION_MAX_FILE_BYTES) {
        return {
          status: "error",
          message: `Each document must be ${Math.round(APPLICATION_MAX_FILE_BYTES / 1024 / 1024)} MB or smaller.`,
          errors: { [entry.field]: ["This file is too large"] },
        };
      }
      files.push({ file: value, label: entry.label });
    }
  }
  if (files.length > APPLICATION_MAX_FILES) {
    return { status: "error", message: `Upload at most ${APPLICATION_MAX_FILES} documents.` };
  }
  const totalBytes = files.reduce((sum, item) => sum + item.file.size, 0);
  if (totalBytes > APPLICATION_MAX_TOTAL_BYTES) {
    return {
      status: "error",
      message: `Supporting documents must total ${Math.round(APPLICATION_MAX_TOTAL_BYTES / 1024 / 1024)} MB or less.`,
    };
  }

  const spam = looksSpammy(data.additionalNotes);
  const reference = await generateApplicationReference();

  const application = await prisma.admissionApplication.create({
    data: {
      reference,
      parentName: data.parentName,
      relationship: data.relationship,
      phone: normalisePhone(data.phone),
      email: data.email ?? null,
      preferredContactMethod: data.preferredContactMethod,
      childName: data.childName,
      childDateOfBirth: dateOfBirth,
      childGender: data.childGender ?? null,
      programmeOfInterest: data.programmeOfInterest,
      previousSchool: data.previousSchool ?? null,
      currentClass: data.currentClass ?? null,
      medicalNotes: data.medicalNotes ?? null,
      additionalNotes: data.additionalNotes ?? null,
      status: spam ? "SPAM" : "SUBMITTED",
      consentAt: new Date(),
    },
  });

  let savedDocuments = 0;
  try {
    for (const entry of files) {
      const saved = await saveApplicationDocument({
        file: entry.file,
        applicationId: application.id,
        label: entry.label,
      });
      await prisma.applicationDocument.create({
        data: { applicationId: application.id, ...saved },
      });
      savedDocuments += 1;
    }
  } catch (error) {
    // Never leave a half-saved application with unreadable document rows.
    await prisma.admissionApplication.delete({ where: { id: application.id } }).catch(() => undefined);
    await deleteApplicationDirectory(application.id);
    return {
      status: "error",
      message:
        error instanceof Error
          ? `${error.message} Please upload your documents again, or submit without them and bring copies to the school.`
          : "We could not save your documents. Please try again, or submit without them and bring copies to the school.",
    };
  }

  await logAudit({
    action: "application.created",
    entityType: "AdmissionApplication",
    entityId: application.id,
    metadata: { reference, programme: data.programmeOfInterest, documents: savedDocuments },
  });

  if (!spam) {
    await sendApplicationNotification({
      reference,
      parentName: data.parentName,
      phone: normalisePhone(data.phone),
      childName: data.childName,
      programmeOfInterest: data.programmeOfInterest,
      documents: savedDocuments,
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/applications");

  return {
    status: "success",
    message:
      "Your application has been received. Keep the reference below — the school will contact you using your preferred method to discuss the next steps.",
    reference,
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
