import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GalleryForm } from "@/components/admin/GalleryForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteGalleryImage } from "@/app/actions/admin-content";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditGalleryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability("gallery:write");
  const { id } = await params;
  const image = await prisma.galleryImage.findUnique({ where: { id } });
  if (!image) notFound();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/gallery" className="link-arrow">
            <ArrowLeft className="h-4 w-4" /> Back to gallery
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-navy">Edit gallery photo</h1>
          <p className="mt-1 text-sm text-muted">
            {image.category} · updated {formatDateTime(image.updatedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {image.published ? (
            <Link href="/life-at-school" target="_blank" rel="noopener noreferrer" className="admin-btn-outline">
              View gallery <ExternalLink className="h-4 w-4" />
            </Link>
          ) : null}
          <ActionButton
            action={deleteGalleryImage}
            id={image.id}
            label="Delete photo"
            confirmMessage="Delete this gallery entry? The photo file stays in the media library."
          />
        </div>
      </div>
      <GalleryForm image={image} />
    </div>
  );
}
