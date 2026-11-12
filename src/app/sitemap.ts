import type { MetadataRoute } from "next";
import { getEvents, getNews, getProgrammes } from "@/lib/content";

// Generated per request so new programmes and news posts appear without a rebuild.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const [programmes, news, events] = await Promise.all([getProgrammes(), getNews(), getEvents()]);
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/academics`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/admissions`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${base}/apply`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: `${base}/life-at-school`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/news`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/events`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const programmeRoutes: MetadataRoute.Sitemap = programmes.map((programme) => ({
    url: `${base}/academics/${programme.slug}`,
    lastModified: programme.updatedAt,
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  const newsRoutes: MetadataRoute.Sitemap = news.map((post) => ({
    url: `${base}/news/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: "yearly",
    priority: 0.5,
  }));

  const eventRoutes: MetadataRoute.Sitemap = events.map((event) => ({
    url: `${base}/events/${event.slug}`,
    lastModified: event.updatedAt,
    changeFrequency: "weekly",
    priority: 0.55,
  }));

  return [...staticRoutes, ...programmeRoutes, ...newsRoutes, ...eventRoutes];
}
