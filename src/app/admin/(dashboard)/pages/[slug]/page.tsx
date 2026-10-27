import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Info } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionForm } from "@/components/admin/ActionForm";
import { SectionEditor } from "@/components/admin/SectionEditor";
import { savePageSeo } from "@/app/actions/admin-content";

export const dynamic = "force-dynamic";

export default async function PageEditorPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireCapability("content:write");
  const { slug } = await params;

  const page = await prisma.page.findUnique({
    where: { slug },
    include: {
      sections: {
        orderBy: { displayOrder: "asc" },
        include: { items: { orderBy: { displayOrder: "asc" } } },
      },
    },
  });

  if (!page) notFound();

  const publicUrl = page.slug === "home" ? "/" : `/${page.slug}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/pages" className="link-arrow">
            <ArrowLeft className="h-4 w-4" /> All pages
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-navy">{page.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {page.sections.length} sections · editing <span className="font-semibold text-navy">{publicUrl}</span>
          </p>
        </div>
        <Link href={publicUrl} target="_blank" rel="noopener noreferrer" className="admin-btn-outline">
          Preview page <ExternalLink className="h-4 w-4" />
        </Link>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Saving any section updates the live website immediately. To take a section offline without losing its content,
          untick <strong>Show this section</strong>.
        </p>
      </div>

      <div className="space-y-3">
        {page.sections.map((section) => (
          <SectionEditor key={section.id} section={section} pageId={page.id} pageSlug={page.slug} />
        ))}
        {!page.sections.length ? (
          <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
            This page has no editable sections yet. Run the database seed to create the default content.
          </div>
        ) : null}
      </div>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-bold text-navy">Search engine listing</h2>
        <p className="mt-1 text-xs text-muted">
          The title and description shown in Google results. Leave blank to use the site defaults.
        </p>
        <div className="mt-4">
          <ActionForm action={savePageSeo} submitLabel="Save SEO settings" className="space-y-4">
            <input type="hidden" name="pageId" value={page.id} />
            <div>
              <label htmlFor="seoTitle" className="admin-label">
                SEO title
              </label>
              <input
                id="seoTitle"
                name="seoTitle"
                defaultValue={page.seoTitle ?? ""}
                maxLength={200}
                className="admin-input"
                placeholder={`${page.title} | Treasure-Gold Academy`}
              />
            </div>
            <div>
              <label htmlFor="seoDescription" className="admin-label">
                Meta description
              </label>
              <textarea
                id="seoDescription"
                name="seoDescription"
                defaultValue={page.seoDescription ?? ""}
                rows={3}
                maxLength={400}
                className="admin-textarea"
                placeholder="A short, honest summary of this page for search results."
              />
            </div>
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
