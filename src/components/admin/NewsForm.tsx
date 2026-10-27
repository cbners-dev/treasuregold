import Image from "next/image";
import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveNewsPost } from "@/app/actions/admin-content";
import type { NewsPost } from "@prisma/client";

function toLocalInput(date: Date | null | undefined): string {
  if (!date) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function NewsForm({ post }: { post?: NewsPost }) {
  return (
    <ActionForm
      action={saveNewsPost}
      submitLabel={post ? "Save article" : "Create article"}
      className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      {post ? <input type="hidden" name="id" value={post.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="admin-label">
            Headline *
          </label>
          <input
            id="title"
            name="title"
            defaultValue={post?.title}
            required
            maxLength={200}
            className="admin-input"
            placeholder="e.g. Admission enquiries now open for the new session"
          />
        </div>
        <div>
          <label htmlFor="slug" className="admin-label">
            URL slug
          </label>
          <input
            id="slug"
            name="slug"
            defaultValue={post?.slug}
            className="admin-input"
            placeholder="leave blank to generate from the headline"
          />
          <p className="mt-1 text-[0.65rem] text-muted">Public page: /news/&lt;slug&gt;</p>
        </div>
        <div>
          <label htmlFor="category" className="admin-label">
            Category
          </label>
          <input
            id="category"
            name="category"
            defaultValue={post?.category ?? ""}
            maxLength={80}
            className="admin-input"
            placeholder="Admissions, School life, Notice…"
          />
        </div>
      </div>

      <div>
        <label htmlFor="excerpt" className="admin-label">
          Short summary
        </label>
        <textarea
          id="excerpt"
          name="excerpt"
          rows={2}
          defaultValue={post?.excerpt ?? ""}
          maxLength={400}
          className="admin-textarea"
          placeholder="One or two sentences shown on cards and search results."
        />
      </div>

      <div>
        <label htmlFor="body" className="admin-label">
          Article body *
        </label>
        <textarea
          id="body"
          name="body"
          rows={14}
          defaultValue={post?.body ?? ""}
          required
          className="admin-textarea font-mono text-[0.8rem]"
          placeholder={
            "Write the update here.\n\nLeave a blank line between paragraphs.\n\n## Section heading\n### Smaller heading\n- Bullet point\n1. Numbered point\n> Pull quote\n**bold** and *italic*"
          }
        />
        <p className="mt-1 text-[0.65rem] text-muted">
          Plain text only. Use blank lines for paragraphs, <code>##</code> for headings, <code>-</code> for bullets and{" "}
          <code>**bold**</code> for emphasis. HTML is not accepted.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="imageUrl" className="admin-label">
            Featured image URL
          </label>
          <input
            id="imageUrl"
            name="imageUrl"
            defaultValue={post?.imageUrl ?? ""}
            className="admin-input"
            placeholder="/images/school-gathering.jpg or /media/..."
          />
          <p className="mt-1 text-[0.65rem] text-muted">
            Upload a photo in the{" "}
            <Link href="/admin/media" className="font-semibold text-navy underline decoration-gold/60 underline-offset-2">
              media library
            </Link>{" "}
            and paste its URL here.
          </p>
        </div>
        <div>
          <label htmlFor="imageAlt" className="admin-label">
            Image alt text
          </label>
          <input
            id="imageAlt"
            name="imageAlt"
            defaultValue={post?.imageAlt ?? ""}
            maxLength={240}
            className="admin-input"
            placeholder="Describe the photograph"
          />
        </div>
      </div>

      {post?.imageUrl ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-cream-50 p-3">
          <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-navy">
            <Image src={post.imageUrl} alt="" fill sizes="80px" className="object-cover" />
          </span>
          <p className="min-w-0 break-all text-[0.68rem] text-muted">{post.imageUrl}</p>
        </div>
      ) : null}

      <div className="grid gap-4 rounded-xl border border-line bg-cream-50 p-4 sm:grid-cols-3">
        <div>
          <label htmlFor="status" className="admin-label">
            Status
          </label>
          <select id="status" name="status" defaultValue={post?.status ?? "DRAFT"} className="admin-select">
            <option value="DRAFT">Draft — private</option>
            <option value="PUBLISHED">Published — live</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
        <div>
          <label htmlFor="publishedAt" className="admin-label">
            Publish date &amp; time
          </label>
          <input
            id="publishedAt"
            name="publishedAt"
            type="datetime-local"
            defaultValue={toLocalInput(post?.publishedAt)}
            className="admin-input"
          />
          <p className="mt-1 text-[0.65rem] text-muted">Leave blank to publish immediately.</p>
        </div>
        <div>
          <label htmlFor="authorDisplayName" className="admin-label">
            Author name (optional)
          </label>
          <input
            id="authorDisplayName"
            name="authorDisplayName"
            defaultValue={post?.authorDisplayName ?? ""}
            className="admin-input"
            placeholder="e.g. School Office"
          />
        </div>
      </div>

      <details className="rounded-xl border border-line bg-cream-50 p-4">
        <summary className="cursor-pointer list-none text-sm font-bold text-navy marker:hidden">
          Search engine settings
        </summary>
        <div className="mt-3 grid gap-3">
          <div>
            <label htmlFor="seoTitle" className="admin-label">
              SEO title
            </label>
            <input id="seoTitle" name="seoTitle" defaultValue={post?.seoTitle ?? ""} maxLength={160} className="admin-input" />
          </div>
          <div>
            <label htmlFor="seoDescription" className="admin-label">
              Meta description
            </label>
            <textarea
              id="seoDescription"
              name="seoDescription"
              rows={2}
              defaultValue={post?.seoDescription ?? ""}
              maxLength={300}
              className="admin-textarea"
            />
          </div>
        </div>
      </details>
    </ActionForm>
  );
}
