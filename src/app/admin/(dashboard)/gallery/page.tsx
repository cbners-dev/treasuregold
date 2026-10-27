import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Images, Plus, Star } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteGalleryImage, toggleGalleryPublished } from "@/app/actions/admin-content";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  await requireCapability("gallery:write");
  const { category } = await searchParams;

  const [images, categories, total, published] = await Promise.all([
    prisma.galleryImage.findMany({
      where: category ? { category } : {},
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.galleryImage.findMany({ distinct: ["category"], select: { category: true }, orderBy: { category: "asc" } }),
    prisma.galleryImage.count(),
    prisma.galleryImage.count({ where: { published: true } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Gallery</h1>
          <p className="mt-1 text-sm text-muted">
            {total} photo{total === 1 ? "" : "s"} · {published} visible on the website. Featured photos also appear on the
            home page.
          </p>
        </div>
        <Link href="/admin/gallery/new" className="admin-btn-gold">
          <Plus className="h-4 w-4" /> Add a photo
        </Link>
      </div>

      {categories.length ? (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/gallery"
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              !category ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-cream"
            }`}
          >
            All photos
          </Link>
          {categories.map((entry) => (
            <Link
              key={entry.category}
              href={`/admin/gallery?category=${encodeURIComponent(entry.category)}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                category === entry.category
                  ? "border-navy bg-navy text-white"
                  : "border-line bg-white text-navy hover:bg-cream"
              }`}
            >
              {entry.category}
            </Link>
          ))}
        </div>
      ) : null}

      {images.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image) => (
            <article key={image.id} className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
              <div className="relative aspect-[4/3] bg-navy">
                <Image src={image.imageUrl} alt={image.altText} fill sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide ${
                      image.published ? "bg-emerald-500 text-white" : "bg-amber-400 text-navy"
                    }`}
                  >
                    {image.published ? "Published" : "Hidden"}
                  </span>
                  {image.featured ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[0.6rem] font-bold uppercase tracking-wide text-navy">
                      <Star className="h-3 w-3" /> Featured
                    </span>
                  ) : null}
                </div>
                <span className="absolute bottom-2 right-2 rounded-full bg-navy/80 px-2 py-0.5 text-[0.6rem] font-semibold text-white">
                  #{image.displayOrder}
                </span>
              </div>

              <div className="space-y-3 p-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-600">{image.category}</p>
                  <p className="mt-1 line-clamp-2 text-sm font-semibold text-navy">{image.caption ?? image.altText}</p>
                  <p className="mt-1 line-clamp-2 text-[0.68rem] text-muted">Alt: {image.altText}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <Link href={`/admin/gallery/${image.id}`} className="admin-btn-outline !px-2.5 !py-1.5 text-xs">
                    Edit <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <ActionButton
                    action={toggleGalleryPublished}
                    id={image.id}
                    label={image.published ? "Unpublish" : "Publish"}
                    tone={image.published ? "neutral" : "success"}
                    confirmMessage={
                      image.published ? "Hide this photo from the public gallery?" : "Show this photo on the public gallery?"
                    }
                  />
                  <ActionButton
                    action={deleteGalleryImage}
                    id={image.id}
                    label="Delete"
                    confirmMessage="Delete this gallery entry? The photo file stays in the media library."
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white px-6 py-14 text-center shadow-soft">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cream text-gold-600">
            <Images className="h-6 w-6" />
          </span>
          <p className="mt-3 font-display text-lg font-bold text-navy">No photos in this view</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            Upload an approved school photograph to begin building the gallery. Only use images the school has permission
            to publish.
          </p>
          <Link href="/admin/gallery/new" className="admin-btn mt-5">
            <Plus className="h-4 w-4" /> Add a photo
          </Link>
        </div>
      )}
    </div>
  );
}
