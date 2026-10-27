"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/form-state";
import { deleteMediaFile, saveImageUpload } from "@/lib/media";
import { contactUpdateSchema, enquiryUpdateSchema } from "@/lib/validation";

const DENIED: FormState = { status: "error", message: "You do not have permission to do that." };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export async function updateEnquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("enquiries:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = enquiryUpdateSchema.safeParse({
    status: text(formData, "status"),
    assignedToId: text(formData, "assignedToId"),
    note: text(formData, "note"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the enquiry update.", errors: parsed.error.flatten().fieldErrors };
  }

  const enquiry = await prisma.admissionEnquiry.findUnique({ where: { id } });
  if (!enquiry) return { status: "error", message: "Enquiry not found." };

  await prisma.admissionEnquiry.update({
    where: { id },
    data: {
      status: parsed.data.status,
      assignedToId: parsed.data.assignedToId || null,
    },
  });

  if (parsed.data.note) {
    await prisma.enquiryNote.create({
      data: { enquiryId: id, authorId: user.id, note: parsed.data.note },
    });
  }

  await logAudit({
    actorId: user.id,
    action: "enquiry.updated",
    entityType: "AdmissionEnquiry",
    entityId: id,
    metadata: { status: parsed.data.status, noteAdded: Boolean(parsed.data.note) },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${id}`);
  return { status: "success", message: "Enquiry updated." };
}

export async function updateContactMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("content:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = contactUpdateSchema.safeParse({ status: text(formData, "status") });
  if (!parsed.success) return { status: "error", message: "Invalid status." };

  await prisma.contactMessage.update({ where: { id }, data: { status: parsed.data.status } });
  await logAudit({
    actorId: user.id,
    action: "contact_message.updated",
    entityType: "ContactMessage",
    entityId: id,
    metadata: { status: parsed.data.status },
  });
  revalidatePath("/admin/messages");
  return { status: "success", message: "Message status updated." };
}

export async function uploadMedia(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("media:write");
  if (!user) return DENIED;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Choose an image file to upload." };
  }

  try {
    const asset = await saveImageUpload({
      file,
      uploadedById: user.id,
      altText: text(formData, "altText") || null,
    });
    await logAudit({
      actorId: user.id,
      action: "media.uploaded",
      entityType: "MediaAsset",
      entityId: asset.id,
      metadata: { filename: asset.originalFilename, mimeType: asset.mimeType, size: asset.fileSize },
    });
    revalidatePath("/admin/media");
    return { status: "success", message: `Uploaded ${asset.originalFilename}.`, redirectTo: "/admin/media" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Upload failed. Please try again.",
    };
  }
}

export async function updateMediaAlt(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("media:write");
  if (!user) return DENIED;
  const id = text(formData, "id");
  const altText = text(formData, "altText");
  if (altText.length < 3) return { status: "error", message: "Alt text should describe the image." };
  await prisma.mediaAsset.update({ where: { id }, data: { altText } });
  await logAudit({ actorId: user.id, action: "media.alt_updated", entityType: "MediaAsset", entityId: id });
  revalidatePath("/admin/media");
  return { status: "success", message: "Alt text updated." };
}

export async function deleteMedia(formData: FormData): Promise<void> {
  const user = await authorize("media:write");
  if (!user) return;
  const id = text(formData, "id");
  const asset = await prisma.mediaAsset.findUnique({ where: { id }, include: { galleryImages: true } });
  if (!asset) return;

  if (asset.galleryImages.length > 0) {
    redirect("/admin/media?error=in-use");
  }

  await prisma.mediaAsset.delete({ where: { id } });
  if (!asset.url.startsWith("http")) {
    await deleteMediaFile(asset.storageKey);
  }
  await logAudit({
    actorId: user.id,
    action: "media.deleted",
    entityType: "MediaAsset",
    entityId: id,
    metadata: { filename: asset.originalFilename },
  });
  revalidatePath("/admin/media");
}

export async function deleteEnquiryNote(formData: FormData): Promise<void> {
  const user = await authorize("enquiries:write");
  if (!user) return;
  const id = text(formData, "id");
  const note = await prisma.enquiryNote.findUnique({ where: { id } });
  if (!note || note.authorId !== user.id) return;
  await prisma.enquiryNote.delete({ where: { id } });
  await logAudit({ actorId: user.id, action: "enquiry_note.deleted", entityType: "EnquiryNote", entityId: id });
  revalidatePath(`/admin/enquiries/${note.enquiryId}`);
}
