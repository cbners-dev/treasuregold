import Image from "next/image";
import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveGalleryImage } from "@/app/actions/admin-content";
import { GALLERY_CATEGORIES } from "@/lib/constants";
import type { GalleryImage } from "@prisma/client";

export function GalleryForm({ image }: { image?: GalleryImage }) {
  const categories = Array.from(new Set([...GALLERY_CATEGORIES, ...(image ? [image.category] : [])]));

  return (
    <ActionForm
      action={saveGalleryImage}
      submitLabel={image ? "Save photo" : "Add photo"}
      className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      {image ? <input type="hidden" name="id" value={image.id} /> : null}
      {image?.assetId ? <input type="hidden" name="assetId" value={image.assetId} /> : null}

      <div>
        <label htmlFor="imageUrl" className="admin-label">
          Image URL *
        </label>
        <input
          id="imageUrl"
          name="imageUrl"
          defaultValue={image?.imageUrl ?? ""}
          required
          className="admin-input"
          placeholder="/images/classroom-activity.jpg or /media/..."
        />
        <p className="mt-1 text-[0.65rem] text-muted">
          Use an approved school photograph. Upload new files in the{" "}
          <Link href="/admin/media" className="font-semibold text-navy underline decoration-gold/60 underline-offset-2">
            media library
          </Link>{" "}
          and paste the URL here.
        </p>
      </div>

      {image?.imageUrl ? (
        <div className="relative aspect-[4/3] w-full max-w-sm overflow-hidden rounded-xl border border-line bg-navy">
          <Image src={image.imageUrl} alt={image.altText} fill sizes="384px" className="object-cover" />
        </div>
      ) : null}

      <div>
        <label htmlFor="altText" className="admin-label">
          Alt text * <span className="font-normal normal-case tracking-normal text-muted">— describes the photo for screen readers</span>
        </label>
        <input
          id="altText"
          name="altText"
          defaultValue={image?.altText}
          required
          minLength={3}
          maxLength={240}
          className="admin-input"
          placeholder="e.g. Pupils working together in the school computer room"
        />
      </div>

      <div>
        <label htmlFor="caption" className="admin-label">
          Caption
        </label>
        <input
          id="caption"
          name="caption"
          defaultValue={image?.caption ?? ""}
          maxLength={300}
          className="admin-input"
          placeholder="Optional short caption shown with the photo"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="category" className="admin-label">
            Category *
          </label>
          <select id="category" name="category" defaultValue={image?.category ?? GALLERY_CATEGORIES[0]} className="admin-select">
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="displayOrder" className="admin-label">
            Display order
          </label>
          <input
            id="displayOrder"
            name="displayOrder"
            type="number"
            min={0}
            max={999}
            defaultValue={image?.displayOrder ?? 0}
            className="admin-input"
          />
        </div>
        <div className="space-y-2 pt-5">
          <label className="flex items-center gap-2 text-xs font-semibold text-navy">
            <input type="checkbox" name="published" defaultChecked={image?.published ?? true} className="h-4 w-4 rounded border-line" />
            Published
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-navy">
            <input type="checkbox" name="featured" defaultChecked={image?.featured ?? false} className="h-4 w-4 rounded border-line" />
            Feature on home page
          </label>
        </div>
      </div>
    </ActionForm>
  );
}
