import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Image as ImageIcon, Search, Upload } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { can } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { ActionForm } from "@/components/admin/ActionForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { CopyButton } from "@/components/admin/CopyButton";
import { deleteMedia, updateMediaAlt, uploadMedia } from "@/app/actions/admin-ops";
import { MAX_UPLOAD_BYTES } from "@/lib/media";
import { formatDateTime, humanFileSize } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; error?: string }>;
}) {
  const user = await requireCapability("media:write");
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const where = q ? { originalFilename: { contains: q } } : {};

  const [total, assets] = await Promise.all([
    prisma.mediaAsset.count({ where }),
    prisma.mediaAsset.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { galleryImages: true } } },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">Media library</h1>
        <p className="mt-1 text-sm text-muted">
          {total} uploaded image{total === 1 ? "" : "s"}. Every file is checked on the server and stored outside the public
          folder, then served through a controlled URL.
        </p>
      </div>

      {params.error === "in-use" ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800" role="alert">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          That image is used in the gallery. Remove it from the gallery first, then delete it here.
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-12">
        <section className="xl:col-span-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-gold">
              <Upload className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-bold text-navy">Upload an image</h2>
          </div>
          {can(user.role, "media:write") ? (
            <ActionForm
              action={uploadMedia}
              submitLabel="Upload image"
              pendingLabel="Uploading…"
              resetOnSuccess
              confirmMessage={undefined}
              className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-soft"
            >
              <div>
                <label htmlFor="file" className="admin-label">
                  Image file *
                </label>
                <input
                  id="file"
                  name="file"
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="block w-full cursor-pointer rounded-lg border border-dashed border-line bg-cream-50 px-3 py-6 text-xs text-muted file:mr-3 file:rounded-md file:border-0 file:bg-navy file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                />
                <p className="mt-1 text-[0.65rem] text-muted">
                  JPEG, PNG, WebP or GIF · up to {Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.
                </p>
              </div>
              <div>
                <label htmlFor="altText" className="admin-label">
                  Alt text
                </label>
                <input
                  id="altText"
                  name="altText"
                  maxLength={240}
                  className="admin-input"
                  placeholder="Describe the image (you can edit this later)"
                />
              </div>
              <p className="text-[0.65rem] leading-5 text-muted">
                After uploading, use <span className="font-semibold text-navy">Copy URL</span> on the image and paste it
                into a page section, programme, article or gallery entry.
              </p>
            </ActionForm>
          ) : null}
        </section>

        <section className="xl:col-span-8">
          <form method="get" className="mb-4 rounded-2xl border border-line bg-white p-4 shadow-soft">
            <label htmlFor="q" className="admin-label">
              Search by filename
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input id="q" name="q" defaultValue={q} className="admin-input pl-9" placeholder="e.g. classroom" />
              </div>
              <button type="submit" className="admin-btn">
                Search
              </button>
            </div>
          </form>

          {assets.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {assets.map((asset) => (
                <article key={asset.id} className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
                  <div className="relative aspect-[4/3] bg-navy">
                    <Image
                      src={`/media/${asset.id}`}
                      alt={asset.altText ?? asset.originalFilename}
                      fill
                      sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy" title={asset.originalFilename}>
                        {asset.originalFilename}
                      </p>
                      <p className="mt-0.5 text-[0.65rem] text-muted">
                        {humanFileSize(asset.fileSize)} · {asset.mimeType.replace("image/", "").toUpperCase()} ·{" "}
                        {formatDateTime(asset.createdAt)}
                      </p>
                      <p className="mt-1 break-all text-[0.65rem] text-muted">/media/{asset.id}</p>
                    </div>

                    <ActionForm
                      action={updateMediaAlt}
                      submitLabel="Save alt"
                      className="space-y-2"
                      submitClassName="!px-3 !py-1.5 text-xs"
                    >
                      <input type="hidden" name="id" value={asset.id} />
                      <label htmlFor={`alt-${asset.id}`} className="sr-only">
                        Alt text for {asset.originalFilename}
                      </label>
                      <input
                        id={`alt-${asset.id}`}
                        name="altText"
                        defaultValue={asset.altText ?? ""}
                        minLength={3}
                        maxLength={240}
                        className="admin-input !py-1.5 text-xs"
                        placeholder="Add alt text…"
                      />
                    </ActionForm>

                    <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      <CopyButton value={`/media/${asset.id}`} />
                      {asset._count.galleryImages > 0 ? (
                        <span className="rounded-full bg-cream px-2 py-0.5 text-[0.6rem] font-semibold text-navy">
                          Used in gallery
                        </span>
                      ) : null}
                      <div className="ml-auto">
                        <ActionButton
                          action={deleteMedia}
                          id={asset.id}
                          label="Delete"
                          confirmMessage={`Delete ${asset.originalFilename}? The file is removed from the server.`}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-white px-6 py-14 text-center shadow-soft">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cream text-gold-600">
                <ImageIcon className="h-6 w-6" />
              </span>
              <p className="mt-3 font-display text-lg font-bold text-navy">
                {q ? "No images match that search" : "No uploads yet"}
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted">
                {q
                  ? "Try a shorter filename or clear the search."
                  : "Upload the first approved school photograph using the form. Bundled images in /public/images are already available by URL."}
              </p>
            </div>
          )}

          {pages > 1 ? (
            <nav className="mt-4 flex items-center justify-between gap-3" aria-label="Media pagination">
              <p className="text-xs text-muted">
                Page {page} of {pages}
              </p>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Link
                    href={`/admin/media?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) }).toString()}`}
                    className="admin-btn-outline !py-1.5 text-xs"
                  >
                    Previous
                  </Link>
                ) : null}
                {page < pages ? (
                  <Link
                    href={`/admin/media?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) }).toString()}`}
                    className="admin-btn-outline !py-1.5 text-xs"
                  >
                    Next
                  </Link>
                ) : null}
              </div>
            </nav>
          ) : null}
        </section>
      </div>

      <div className="rounded-2xl border border-line bg-cream-50 p-5 text-xs leading-6 text-muted">
        <p className="font-bold text-navy">Storage note</p>
        <p className="mt-1">
          Development stores uploads in the project&apos;s <code>uploads/</code> folder. In production, point{" "}
          <code>UPLOAD_DIR</code> at a persistent volume (or connect S3/Cloudinary) so files survive deployments. See the
          README for the production checklist.
        </p>
      </div>
    </div>
  );
}
