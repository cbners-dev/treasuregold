import Link from "next/link";
import Image from "next/image";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveProgramme } from "@/app/actions/admin-content";
import type { Programme } from "@prisma/client";

export function ProgrammeForm({ programme }: { programme?: Programme }) {
  return (
    <ActionForm
      action={saveProgramme}
      submitLabel={programme ? "Save programme" : "Create programme"}
      className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      {programme ? <input type="hidden" name="id" value={programme.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="admin-label">
            Programme name *
          </label>
          <input id="name" name="name" defaultValue={programme?.name} required className="admin-input" placeholder="Primary School" />
        </div>
        <div>
          <label htmlFor="gradeRange" className="admin-label">
            Grade range *
          </label>
          <input
            id="gradeRange"
            name="gradeRange"
            defaultValue={programme?.gradeRange}
            required
            className="admin-input"
            placeholder="Grade 1–5"
          />
        </div>
        <div>
          <label htmlFor="slug" className="admin-label">
            URL slug
          </label>
          <input
            id="slug"
            name="slug"
            defaultValue={programme?.slug}
            className="admin-input"
            placeholder="leave blank to generate from the name"
          />
          <p className="mt-1 text-[0.65rem] text-muted">Public page: /academics/&lt;slug&gt;</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="displayOrder" className="admin-label">
              Order
            </label>
            <input
              id="displayOrder"
              name="displayOrder"
              type="number"
              min={0}
              max={999}
              defaultValue={programme?.displayOrder ?? 0}
              className="admin-input"
            />
          </div>
          <div>
            <label htmlFor="status" className="admin-label">
              Status
            </label>
            <select id="status" name="status" defaultValue={programme?.status ?? "PUBLISHED"} className="admin-select">
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="shortDescription" className="admin-label">
          Short description * <span className="font-normal normal-case tracking-normal text-muted">— used on cards</span>
        </label>
        <textarea
          id="shortDescription"
          name="shortDescription"
          rows={3}
          defaultValue={programme?.shortDescription}
          required
          maxLength={400}
          className="admin-textarea"
        />
      </div>

      <div>
        <label htmlFor="fullDescription" className="admin-label">
          Full description
        </label>
        <textarea
          id="fullDescription"
          name="fullDescription"
          rows={8}
          defaultValue={programme?.fullDescription ?? ""}
          className="admin-textarea"
          placeholder={"Write the programme details here.\n\nLeave a blank line between paragraphs. Use ## for a heading and - for bullet points."}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="imageUrl" className="admin-label">
            Image URL
          </label>
          <input
            id="imageUrl"
            name="imageUrl"
            defaultValue={programme?.imageUrl ?? ""}
            className="admin-input"
            placeholder="/images/classroom-activity.jpg or /media/..."
          />
          <p className="mt-1 text-[0.65rem] text-muted">
            Upload new photos in the{" "}
            <Link href="/admin/media" className="font-semibold text-navy underline decoration-gold/60 underline-offset-2">
              media library
            </Link>{" "}
            and paste the URL here.
          </p>
        </div>
        <div>
          <label htmlFor="imageAlt" className="admin-label">
            Image alt text
          </label>
          <input
            id="imageAlt"
            name="imageAlt"
            defaultValue={programme?.imageAlt ?? ""}
            className="admin-input"
            placeholder="Describe the photograph for screen readers"
          />
        </div>
      </div>

      {programme?.imageUrl ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-cream-50 p-3">
          <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-navy">
            <Image src={programme.imageUrl} alt="" fill sizes="80px" className="object-cover" />
          </span>
          <p className="min-w-0 break-all text-[0.68rem] text-muted">{programme.imageUrl}</p>
        </div>
      ) : null}

      <details className="rounded-xl border border-line bg-cream-50 p-4">
        <summary className="cursor-pointer list-none text-sm font-bold text-navy marker:hidden">
          Search engine settings
        </summary>
        <div className="mt-3 grid gap-3">
          <div>
            <label htmlFor="seoTitle" className="admin-label">
              SEO title
            </label>
            <input id="seoTitle" name="seoTitle" defaultValue={programme?.seoTitle ?? ""} maxLength={160} className="admin-input" />
          </div>
          <div>
            <label htmlFor="seoDescription" className="admin-label">
              Meta description
            </label>
            <textarea
              id="seoDescription"
              name="seoDescription"
              rows={2}
              defaultValue={programme?.seoDescription ?? ""}
              maxLength={300}
              className="admin-textarea"
            />
          </div>
        </div>
      </details>
    </ActionForm>
  );
}
