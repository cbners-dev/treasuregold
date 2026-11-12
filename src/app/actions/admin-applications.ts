"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { applicationUpdateSchema } from "@/lib/validation";
import { deleteApplicationDirectory, deleteApplicationFile } from "@/lib/media";
import type { FormState } from "@/lib/form-state";

const DENIED: FormState = { status: "error", message: "You do not have permission to do that." };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function updateApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("enquiries:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = applicationUpdateSchema.safeParse({
    status: text(formData, "status"),
    assignedToId: text(formData, "assignedToId"),
    note: text(formData, "note"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the application update.", errors: parsed.error.flatten().fieldErrors };
  }

  const application = await prisma.admissionApplication.findUnique({ where: { id } });
  if (!application) return { status: "error", message: "Application not found." };

  await prisma.admissionApplication.update({
    where: { id },
    data: {
      status: parsed.data.status,
      assignedToId: parsed.data.assignedToId || null,
    },
  });

  if (parsed.data.note) {
    await prisma.applicationNote.create({
      data: { applicationId: id, authorId: user.id, note: parsed.data.note },
    });
  }

  await logAudit({
    actorId: user.id,
    action: "application.updated",
    entityType: "AdmissionApplication",
    entityId: id,
    metadata: {
      reference: application.reference,
      status: parsed.data.status,
      noteAdded: Boolean(parsed.data.note),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${id}`);
  return { status: "success", message: "Application updated." };
}

export async function deleteApplicationNote(formData: FormData): Promise<void> {
  const user = await authorize("enquiries:write");
  if (!user) return;
  const id = text(formData, "id");
  const note = await prisma.applicationNote.findUnique({ where: { id } });
  if (!note || note.authorId !== user.id) return;
  await prisma.applicationNote.delete({ where: { id } });
  await logAudit({
    actorId: user.id,
    action: "application_note.deleted",
    entityType: "ApplicationNote",
    entityId: id,
  });
  revalidatePath(`/admin/applications/${note.applicationId}`);
}

export async function deleteApplicationDocument(formData: FormData): Promise<void> {
  const user = await authorize("enquiries:write");
  if (!user) return;
  const id = text(formData, "id");
  const document = await prisma.applicationDocument.findUnique({ where: { id } });
  if (!document) return;
  await prisma.applicationDocument.delete({ where: { id } });
  await deleteApplicationFile(document.storageKey);
  await logAudit({
    actorId: user.id,
    action: "application_document.deleted",
    entityType: "ApplicationDocument",
    entityId: id,
    metadata: { applicationId: document.applicationId },
  });
  revalidatePath(`/admin/applications/${document.applicationId}`);
}

export async function deleteApplication(formData: FormData): Promise<void> {
  const user = await authorize("applications:delete");
  if (!user) return;
  const id = text(formData, "id");
  const application = await prisma.admissionApplication.findUnique({
    where: { id },
    include: { documents: { select: { storageKey: true } } },
  });
  if (!application) return;
  await prisma.admissionApplication.delete({ where: { id } });
  for (const document of application.documents) {
    await deleteApplicationFile(document.storageKey);
  }
  await deleteApplicationDirectory(application.id);
  await logAudit({
    actorId: user.id,
    action: "application.deleted",
    entityType: "AdmissionApplication",
    entityId: id,
    metadata: { reference: application.reference },
  });
  revalidatePath("/admin");
  revalidatePath("/admin/applications");
}
