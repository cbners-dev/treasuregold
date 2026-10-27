import { ActionForm } from "@/components/admin/ActionForm";
import { createGalleryFromUpload } from "@/app/actions/admin-content";
import { GALLERY_CATEGORIES } from "@/lib/constants";
import { MAX_UPLOAD_BYTES } from "@/lib/media";

export function GalleryUploadForm() {
  return (
    <ActionForm
      action={createGalleryFromUpload}
      submitLabel="Upload & add to gallery"
      pendingLabel="Uploading…"
      resetOnSuccess
      className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      <div>
        <label htmlFor="file" className="admin-label">
          Photograph *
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
          JPEG, PNG, WebP or GIF · up to {Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB. The file type is verified on the
          server.
        </p>
      </div>

      <div>
        <label htmlFor="altText" className="admin-label">
          Alt text *
        </label>
        <input
          id="altText"
          name="altText"
          required
          minLength={3}
          maxLength={240}
          className="admin-input"
          placeholder="Describe what is happening in the photograph"
        />
      </div>

      <div>
        <label htmlFor="caption" className="admin-label">
          Caption
        </label>
        <input id="caption" name="caption" maxLength={300} className="admin-input" placeholder="Optional caption" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="admin-label">
            Category *
          </label>
          <select id="category" name="category" defaultValue={GALLERY_CATEGORIES[0]} className="admin-select">
            {GALLERY_CATEGORIES.map((category) => (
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
          <input id="displayOrder" name="displayOrder" type="number" min={0} max={999} defaultValue={0} className="admin-input" />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-xs font-semibold text-navy">
          <input type="checkbox" name="published" defaultChecked className="h-4 w-4 rounded border-line" />
          Publish immediately
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-navy">
          <input type="checkbox" name="featured" className="h-4 w-4 rounded border-line" />
          Feature on home page
        </label>
      </div>
    </ActionForm>
  );
}
