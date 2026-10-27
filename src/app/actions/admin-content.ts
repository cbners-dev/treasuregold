"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { authorize } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { FormState } from "@/lib/form-state";
import {
  announcementSchema,
  gallerySchema,
  newsSchema,
  programmeSchema,
  sectionItemSchema,
  sectionSchema,
} from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { mediaPublicUrl, saveImageUpload } from "@/lib/media";

const DENIED: FormState = { status: "error", message: "You do not have permission to do that." };

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}
function bool(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}
function dateOrNull(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
function fieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[] | undefined> } }) {
  return error.flatten().fieldErrors;
}
function refresh(publicPaths: string[] = []) {
  for (const path of ["/", ...publicPaths]) revalidatePath(path);
  revalidatePath("/admin", "layout");
}

async function uniqueSlug(
  kind: "programme" | "news",
  base: string,
  excludeId?: string
): Promise<string> {
  const root = slugify(base) || `item-${Date.now()}`;
  let candidate = root;
  let counter = 1;
  for (;;) {
    const existing =
      kind === "programme"
        ? await prisma.programme.findUnique({ where: { slug: candidate }, select: { id: true } })
        : await prisma.newsPost.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing || existing.id === excludeId) return candidate;
    counter += 1;
    candidate = `${root}-${counter}`;
  }
}

/* ------------------------------- Pages ---------------------------------- */

export async function savePageSection(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("content:write");
  if (!user) return DENIED;

  const pageId = text(formData, "pageId");
  const sectionKey = text(formData, "sectionKey");
  if (!pageId || !sectionKey) return { status: "error", message: "Missing page section reference." };

  const parsed = sectionSchema.safeParse({
    heading: text(formData, "heading"),
    eyebrow: text(formData, "eyebrow"),
    subheading: text(formData, "subheading"),
    body: text(formData, "body"),
    imageUrl: text(formData, "imageUrl"),
    imageAlt: text(formData, "imageAlt"),
    buttonLabel: text(formData, "buttonLabel"),
    buttonUrl: text(formData, "buttonUrl"),
    secondaryLabel: text(formData, "secondaryLabel"),
    secondaryUrl: text(formData, "secondaryUrl"),
    visible: bool(formData, "visible"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the fields.", errors: fieldErrors(parsed.error) };
  }

  const section = await prisma.pageSection.findUnique({
    where: { pageId_sectionKey: { pageId, sectionKey } },
    include: { page: true },
  });
  if (!section) return { status: "error", message: "Section not found." };

  await prisma.pageSection.update({
    where: { id: section.id },
    data: {
      ...parsed.data,
      displayOrder: Number(formData.get("displayOrder") ?? section.displayOrder) || 0,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "page_section.updated",
    entityType: "PageSection",
    entityId: section.id,
    metadata: { page: section.page.slug, sectionKey },
  });

  refresh([`/${section.page.slug === "home" ? "" : section.page.slug}`]);
  return { status: "success", message: "Section saved and published." };
}

export async function savePageSeo(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("content:write");
  if (!user) return DENIED;

  const pageId = text(formData, "pageId");
  const page = await prisma.page.findUnique({ where: { id: pageId } });
  if (!page) return { status: "error", message: "Page not found." };

  const seoTitle = text(formData, "seoTitle");
  const seoDescription = text(formData, "seoDescription");
  if (seoTitle.length > 200 || seoDescription.length > 400) {
    return { status: "error", message: "SEO title or description is too long." };
  }

  await prisma.page.update({
    where: { id: pageId },
    data: { seoTitle: seoTitle || null, seoDescription: seoDescription || null },
  });
  await logAudit({
    actorId: user.id,
    action: "page.seo_updated",
    entityType: "Page",
    entityId: pageId,
    metadata: { slug: page.slug },
  });
  refresh([`/${page.slug === "home" ? "" : page.slug}`]);
  return { status: "success", message: "SEO settings saved." };
}

export async function createSectionItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("content:write");
  if (!user) return DENIED;

  const sectionId = text(formData, "sectionId");
  const parsed = sectionItemSchema.safeParse({
    label: text(formData, "label"),
    description: text(formData, "description"),
    icon: text(formData, "icon"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the item fields.", errors: fieldErrors(parsed.error) };
  }
  const section = await prisma.pageSection.findUnique({ where: { id: sectionId }, include: { page: true } });
  if (!section) return { status: "error", message: "Section not found." };

  const last = await prisma.sectionItem.findFirst({
    where: { sectionId },
    orderBy: { displayOrder: "desc" },
    select: { displayOrder: true },
  });

  const item = await prisma.sectionItem.create({
    data: {
      sectionId,
      label: parsed.data.label,
      description: parsed.data.description ?? null,
      icon: parsed.data.icon ?? null,
      displayOrder: (last?.displayOrder ?? 0) + 1,
    },
  });

  await logAudit({
    actorId: user.id,
    action: "section_item.created",
    entityType: "SectionItem",
    entityId: item.id,
    metadata: { page: section.page.slug, sectionKey: section.sectionKey },
  });

  refresh([`/${section.page.slug === "home" ? "" : section.page.slug}`]);
  return { status: "success", message: "Item added.", redirectTo: `/admin/pages/${section.pageId}` };
}

export async function updateSectionItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("content:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = sectionItemSchema.safeParse({
    label: text(formData, "label"),
    description: text(formData, "description"),
    icon: text(formData, "icon"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the item fields.", errors: fieldErrors(parsed.error) };
  }
  const item = await prisma.sectionItem.update({
    where: { id },
    data: {
      label: parsed.data.label,
      description: parsed.data.description ?? null,
      icon: parsed.data.icon ?? null,
      visible: bool(formData, "visible"),
    },
    include: { section: { include: { page: true } } },
  });

  await logAudit({
    actorId: user.id,
    action: "section_item.updated",
    entityType: "SectionItem",
    entityId: id,
    metadata: { page: item.section.page.slug },
  });
  refresh([`/${item.section.page.slug === "home" ? "" : item.section.page.slug}`]);
  return { status: "success", message: "Item saved." };
}

export async function deleteSectionItem(formData: FormData): Promise<void> {
  const user = await authorize("content:write");
  if (!user) return;
  const id = text(formData, "id");
  const item = await prisma.sectionItem.findUnique({ where: { id }, include: { section: { include: { page: true } } } });
  if (!item) return;
  await prisma.sectionItem.delete({ where: { id } });
  await logAudit({
    actorId: user.id,
    action: "section_item.deleted",
    entityType: "SectionItem",
    entityId: id,
    metadata: { page: item.section.page.slug, label: item.label },
  });
  refresh([`/${item.section.page.slug === "home" ? "" : item.section.page.slug}`]);
  revalidatePath(`/admin/pages/${item.section.pageId}`);
}

export async function moveSectionItem(formData: FormData): Promise<void> {
  const user = await authorize("content:write");
  if (!user) return;
  const id = text(formData, "id");
  const direction = text(formData, "direction");
  const item = await prisma.sectionItem.findUnique({
    where: { id },
    include: { section: { select: { pageId: true } } },
  });
  if (!item) return;

  const siblings = await prisma.sectionItem.findMany({
    where: { sectionId: item.sectionId },
    orderBy: { displayOrder: "asc" },
  });
  const index = siblings.findIndex((entry) => entry.id === id);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= siblings.length) return;

  const other = siblings[swapWith];
  await prisma.$transaction([
    prisma.sectionItem.update({ where: { id: item.id }, data: { displayOrder: other.displayOrder } }),
    prisma.sectionItem.update({ where: { id: other.id }, data: { displayOrder: item.displayOrder } }),
  ]);
  await logAudit({ actorId: user.id, action: "section_item.reordered", entityType: "SectionItem", entityId: id });
  revalidatePath(`/admin/pages/${item.section.pageId}`);
}

/* ----------------------------- Programmes -------------------------------- */

export async function saveProgramme(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("programmes:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = programmeSchema.safeParse({
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    gradeRange: text(formData, "gradeRange"),
    shortDescription: text(formData, "shortDescription"),
    fullDescription: text(formData, "fullDescription"),
    imageUrl: text(formData, "imageUrl"),
    imageAlt: text(formData, "imageAlt"),
    displayOrder: text(formData, "displayOrder") || 0,
    status: text(formData, "status") || "PUBLISHED",
    seoTitle: text(formData, "seoTitle"),
    seoDescription: text(formData, "seoDescription"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the programme fields.", errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const slug = await uniqueSlug("programme", data.slug || data.name, id || undefined);
  const payload = {
    name: data.name,
    slug,
    gradeRange: data.gradeRange,
    shortDescription: data.shortDescription,
    fullDescription: data.fullDescription ?? null,
    imageUrl: data.imageUrl ?? null,
    imageAlt: data.imageAlt ?? null,
    displayOrder: data.displayOrder,
    status: data.status,
    seoTitle: data.seoTitle ?? null,
    seoDescription: data.seoDescription ?? null,
  };

  if (id) {
    await prisma.programme.update({ where: { id }, data: payload });
    await logAudit({ actorId: user.id, action: "programme.updated", entityType: "Programme", entityId: id, metadata: { name: data.name } });
  } else {
    const created = await prisma.programme.create({ data: payload });
    await logAudit({ actorId: user.id, action: "programme.created", entityType: "Programme", entityId: created.id, metadata: { name: data.name } });
  }

  refresh(["/academics"]);
  return { status: "success", message: "Programme saved.", redirectTo: "/admin/programmes" };
}

export async function deleteProgramme(formData: FormData): Promise<void> {
  const user = await authorize("programmes:write");
  if (!user) return;
  const id = text(formData, "id");
  const programme = await prisma.programme.findUnique({ where: { id } });
  if (!programme) return;
  await prisma.programme.delete({ where: { id } });
  await logAudit({ actorId: user.id, action: "programme.deleted", entityType: "Programme", entityId: id, metadata: { name: programme.name } });
  refresh(["/academics"]);
}

/* -------------------------------- News ----------------------------------- */

export async function saveNewsPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("news:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = newsSchema.safeParse({
    title: text(formData, "title"),
    slug: text(formData, "slug"),
    excerpt: text(formData, "excerpt"),
    body: text(formData, "body"),
    imageUrl: text(formData, "imageUrl"),
    imageAlt: text(formData, "imageAlt"),
    authorDisplayName: text(formData, "authorDisplayName"),
    category: text(formData, "category"),
    status: text(formData, "status") || "DRAFT",
    publishedAt: text(formData, "publishedAt"),
    seoTitle: text(formData, "seoTitle"),
    seoDescription: text(formData, "seoDescription"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the article fields.", errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const slug = await uniqueSlug("news", data.slug || data.title, id || undefined);
  const publishedAt =
    data.status === "PUBLISHED"
      ? dateOrNull(data.publishedAt ?? "") ?? new Date()
      : dateOrNull(data.publishedAt ?? "");

  const payload = {
    title: data.title,
    slug,
    excerpt: data.excerpt ?? null,
    body: data.body,
    imageUrl: data.imageUrl ?? null,
    imageAlt: data.imageAlt ?? null,
    authorDisplayName: data.authorDisplayName ?? null,
    category: data.category ?? null,
    status: data.status,
    publishedAt,
    seoTitle: data.seoTitle ?? null,
    seoDescription: data.seoDescription ?? null,
  };

  if (id) {
    await prisma.newsPost.update({ where: { id }, data: payload });
    await logAudit({ actorId: user.id, action: "news.updated", entityType: "NewsPost", entityId: id, metadata: { title: data.title, status: data.status } });
  } else {
    const created = await prisma.newsPost.create({ data: payload });
    await logAudit({ actorId: user.id, action: "news.created", entityType: "NewsPost", entityId: created.id, metadata: { title: data.title, status: data.status } });
  }

  refresh(["/news", `/news/${slug}`]);
  return { status: "success", message: "Article saved.", redirectTo: "/admin/news" };
}

export async function deleteNewsPost(formData: FormData): Promise<void> {
  const user = await authorize("news:write");
  if (!user) return;
  const id = text(formData, "id");
  const post = await prisma.newsPost.findUnique({ where: { id } });
  if (!post) return;
  await prisma.newsPost.delete({ where: { id } });
  await logAudit({ actorId: user.id, action: "news.deleted", entityType: "NewsPost", entityId: id, metadata: { title: post.title } });
  refresh(["/news", `/news/${post.slug}`]);
}

/* ------------------------------- Gallery --------------------------------- */

export async function saveGalleryImage(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("gallery:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = gallerySchema.safeParse({
    imageUrl: text(formData, "imageUrl"),
    altText: text(formData, "altText"),
    caption: text(formData, "caption"),
    category: text(formData, "category"),
    displayOrder: text(formData, "displayOrder") || 0,
    featured: bool(formData, "featured"),
    published: bool(formData, "published"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the photo fields.", errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const assetId = text(formData, "assetId") || null;
  const payload = { ...data, caption: data.caption ?? null, assetId };

  if (id) {
    await prisma.galleryImage.update({ where: { id }, data: payload });
    await logAudit({ actorId: user.id, action: "gallery.updated", entityType: "GalleryImage", entityId: id, metadata: { category: data.category } });
  } else {
    const created = await prisma.galleryImage.create({ data: payload });
    await logAudit({ actorId: user.id, action: "gallery.created", entityType: "GalleryImage", entityId: created.id, metadata: { category: data.category } });
  }

  refresh(["/life-at-school"]);
  return { status: "success", message: "Photo saved.", redirectTo: "/admin/gallery" };
}

export async function createGalleryFromUpload(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("gallery:write");
  if (!user) return DENIED;

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Choose a photograph to upload." };
  }

  const parsed = gallerySchema.safeParse({
    imageUrl: "/media/pending",
    altText: text(formData, "altText"),
    caption: text(formData, "caption"),
    category: text(formData, "category"),
    displayOrder: text(formData, "displayOrder") || 0,
    featured: bool(formData, "featured"),
    published: bool(formData, "published"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the photo fields.", errors: fieldErrors(parsed.error) };
  }

  try {
    const asset = await saveImageUpload({
      file,
      uploadedById: user.id,
      altText: parsed.data.altText,
    });

    const created = await prisma.galleryImage.create({
      data: {
        assetId: asset.id,
        imageUrl: mediaPublicUrl(asset.id),
        altText: parsed.data.altText,
        caption: parsed.data.caption ?? null,
        category: parsed.data.category,
        displayOrder: parsed.data.displayOrder,
        featured: parsed.data.featured,
        published: parsed.data.published,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "gallery.uploaded",
      entityType: "GalleryImage",
      entityId: created.id,
      metadata: { filename: asset.originalFilename, category: parsed.data.category },
    });

    refresh(["/life-at-school"]);
    return { status: "success", message: "Photo uploaded and added to the gallery.", redirectTo: "/admin/gallery" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Upload failed. Please try again.",
    };
  }
}

export async function toggleGalleryPublished(formData: FormData): Promise<void> {
  const user = await authorize("gallery:write");
  if (!user) return;
  const id = text(formData, "id");
  const image = await prisma.galleryImage.findUnique({ where: { id } });
  if (!image) return;
  await prisma.galleryImage.update({ where: { id }, data: { published: !image.published } });
  await logAudit({
    actorId: user.id,
    action: image.published ? "gallery.unpublished" : "gallery.published",
    entityType: "GalleryImage",
    entityId: id,
  });
  refresh(["/life-at-school"]);
}

export async function deleteGalleryImage(formData: FormData): Promise<void> {
  const user = await authorize("gallery:write");
  if (!user) return;
  const id = text(formData, "id");
  const image = await prisma.galleryImage.findUnique({ where: { id } });
  if (!image) return;
  await prisma.galleryImage.delete({ where: { id } });
  await logAudit({ actorId: user.id, action: "gallery.deleted", entityType: "GalleryImage", entityId: id, metadata: { category: image.category } });
  refresh(["/life-at-school"]);
}

/* ---------------------------- Announcements ------------------------------ */

export async function saveAnnouncement(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await authorize("announcements:write");
  if (!user) return DENIED;

  const id = text(formData, "id");
  const parsed = announcementSchema.safeParse({
    title: text(formData, "title"),
    message: text(formData, "message"),
    linkLabel: text(formData, "linkLabel"),
    linkUrl: text(formData, "linkUrl"),
    enabled: bool(formData, "enabled"),
    startsAt: text(formData, "startsAt"),
    endsAt: text(formData, "endsAt"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check the announcement fields.", errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;
  const payload = {
    title: data.title,
    message: data.message,
    linkLabel: data.linkLabel ?? null,
    linkUrl: data.linkUrl ?? null,
    enabled: data.enabled,
    startsAt: dateOrNull(data.startsAt ?? ""),
    endsAt: dateOrNull(data.endsAt ?? ""),
  };

  // Only one announcement banner should ever be live on the public site.
  if (payload.enabled) {
    await prisma.announcement.updateMany({
      where: { enabled: true, ...(id ? { id: { not: id } } : {}) },
      data: { enabled: false },
    });
  }

  if (id) {
    await prisma.announcement.update({ where: { id }, data: payload });
    await logAudit({ actorId: user.id, action: "announcement.updated", entityType: "Announcement", entityId: id, metadata: { enabled: data.enabled } });
  } else {
    const created = await prisma.announcement.create({ data: payload });
    await logAudit({ actorId: user.id, action: "announcement.created", entityType: "Announcement", entityId: created.id, metadata: { enabled: data.enabled } });
  }

  refresh();
  return { status: "success", message: "Announcement saved.", redirectTo: "/admin/announcements" };
}

export async function deleteAnnouncement(formData: FormData): Promise<void> {
  const user = await authorize("announcements:write");
  if (!user) return;
  const id = text(formData, "id");
  await prisma.announcement.delete({ where: { id } });
  await logAudit({ actorId: user.id, action: "announcement.deleted", entityType: "Announcement", entityId: id });
  refresh();
}
