import Link from "next/link";
import { ArrowLeft, Link2, Upload } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { GalleryUploadForm } from "@/components/admin/GalleryUploadForm";
import { GalleryForm } from "@/components/admin/GalleryForm";

export const dynamic = "force-dynamic";

export default async function NewGalleryPage() {
  await requireCapability("gallery:write");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/gallery" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> Back to gallery
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">Add a gallery photo</h1>
        <p className="mt-1 text-sm text-muted">
          Upload a new photograph, or add one that already exists in the media library by pasting its URL.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-gold">
              <Upload className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-navy">Upload a photograph</h2>
              <p className="text-[0.68rem] text-muted">Recommended for new photos from the school.</p>
            </div>
          </div>
          <GalleryUploadForm />
        </section>

        <section>
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-cream text-gold-600">
              <Link2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-navy">Add by image URL</h2>
              <p className="text-[0.68rem] text-muted">For bundled images such as /images/classroom-activity.jpg.</p>
            </div>
          </div>
          <GalleryForm />
        </section>
      </div>

      <div className="rounded-2xl border border-line bg-cream-50 p-5 text-xs leading-6 text-muted">
        <p className="font-bold text-navy">Photo consent</p>
        <p className="mt-1">
          Publish only photographs the school has approved for the website. If a parent asks for their child&apos;s photo to
          be removed, unpublish or delete it here and confirm the change with them.
        </p>
      </div>
    </div>
  );
}
