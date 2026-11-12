import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { SCHOOL } from "@/lib/constants";
import type { Prisma } from "@prisma/client";

export type SectionWithItems = Prisma.PageSectionGetPayload<{ include: { items: true } }>;

export type SiteSettings = {
  id: string;
  schoolName: string;
  motto: string;
  address: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
  officialEmail: string | null;
  openingHours: string | null;
  mapEmbedUrl: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  xUrl: string | null;
  youtubeUrl: string | null;
  logoUrl: string;
  faviconUrl: string | null;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  updatedAt: Date;
};

const FALLBACK_SETTINGS: SiteSettings = {
  id: "default",
  schoolName: SCHOOL.name,
  motto: SCHOOL.motto,
  address: SCHOOL.address,
  phonePrimary: SCHOOL.phonePrimary,
  phoneSecondary: SCHOOL.phoneSecondary,
  whatsappNumber: SCHOOL.phonePrimary,
  officialEmail: null,
  openingHours: null,
  mapEmbedUrl: null,
  facebookUrl: null,
  instagramUrl: null,
  xUrl: null,
  youtubeUrl: null,
  logoUrl: "/images/crest.png",
  faviconUrl: null,
  defaultSeoTitle: "Treasure-Gold Academy | Igoba, Akure North, Ondo State",
  defaultSeoDescription:
    "A caring learning community committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow.",
  updatedAt: new Date(),
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const settings = await prisma.schoolSettings.findUnique({ where: { id: "default" } });
    if (!settings) return FALLBACK_SETTINGS;
    return { ...FALLBACK_SETTINGS, ...settings };
  } catch (error) {
    console.error("Unable to load school settings", error);
    return FALLBACK_SETTINGS;
  }
});

export const getPageBySlug = cache(async (slug: string) => {
  return prisma.page.findUnique({
    where: { slug },
    include: {
      sections: {
        where: { visible: true },
        orderBy: { displayOrder: "asc" },
        include: { items: { where: { visible: true }, orderBy: { displayOrder: "asc" } } },
      },
    },
  });
});

export type SectionMap = Record<string, SectionWithItems>;

export function toSectionMap(sections: SectionWithItems[] | undefined): SectionMap {
  const map: SectionMap = {};
  for (const section of sections ?? []) map[section.sectionKey] = section;
  return map;
}

export async function getActiveAnnouncement() {
  const now = new Date();
  try {
    return await prisma.announcement.findFirst({
      where: {
        enabled: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { updatedAt: "desc" },
    });
  } catch {
    return null;
  }
}

export async function getProgrammes(options: { includeUnpublished?: boolean } = {}) {
  return prisma.programme.findMany({
    where: options.includeUnpublished ? {} : { status: "PUBLISHED" },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
}

export async function getProgrammeBySlug(slug: string) {
  return prisma.programme.findFirst({ where: { slug, status: "PUBLISHED" } });
}

export async function getGallery(options: { includeUnpublished?: boolean } = {}) {
  return prisma.galleryImage.findMany({
    where: options.includeUnpublished ? {} : { published: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    include: { asset: { select: { id: true, altText: true } } },
  });
}

export async function getFeaturedGallery(limit = 4) {
  return prisma.galleryImage.findMany({
    where: { published: true, featured: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    take: limit,
  });
}

export async function getNews(options: { includeUnpublished?: boolean; limit?: number } = {}) {
  return prisma.newsPost.findMany({
    where: options.includeUnpublished ? {} : { status: "PUBLISHED", publishedAt: { lte: new Date() } },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: options.limit,
  });
}

export async function getNewsBySlug(slug: string) {
  return prisma.newsPost.findFirst({
    where: { slug, status: "PUBLISHED", publishedAt: { lte: new Date() } },
  });
}

export async function getEvents(
  options: { includeUnpublished?: boolean; limit?: number; from?: "upcoming" | "past" | "all" } = {}
) {
  const now = new Date();
  const from = options.from ?? "all";
  const dateFilter =
    from === "upcoming" ? { startsAt: { gte: now } } : from === "past" ? { startsAt: { lt: now } } : {};
  return prisma.event.findMany({
    where: {
      ...(options.includeUnpublished ? {} : { status: "PUBLISHED" }),
      ...dateFilter,
    },
    // Featured events are pinned to the top of the upcoming list.
    orderBy: from === "past" ? { startsAt: "desc" } : [{ featured: "desc" }, { startsAt: "asc" }],
    take: options.limit,
  });
}

export async function getEventBySlug(slug: string) {
  return prisma.event.findFirst({ where: { slug, status: "PUBLISHED" } });
}

export async function getProgrammeOptions(): Promise<string[]> {
  try {
    const programmes = await prisma.programme.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { displayOrder: "asc" },
      select: { name: true, gradeRange: true },
    });
    if (!programmes.length) return [...SCHOOL.programmeOptions];
    return programmes.map((p) => `${p.name} (${p.gradeRange})`);
  } catch {
    return [...SCHOOL.programmeOptions];
  }
}
