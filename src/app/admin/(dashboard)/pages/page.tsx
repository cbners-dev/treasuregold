import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PAGE_LABELS: Record<string, string> = {
  home: "Home page",
  about: "About us",
  academics: "Academics",
  admissions: "Admissions",
  "life-at-school": "Life at school",
  news: "News & updates",
  contact: "Contact",
  privacy: "Privacy policy",
};

export default async function AdminPagesListPage() {
  await requireCapability("content:read");

  const pages = await prisma.page.findMany({
    orderBy: { createdAt: "asc" },
    include: { sections: { select: { id: true, visible: true } } },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">Page content</h1>
        <p className="mt-1 text-sm text-muted">
          Edit the words, images, buttons and lists that appear on each public page. Changes publish immediately.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {pages.map((page) => {
          const visible = page.sections.filter((section) => section.visible).length;
          return (
            <Link
              key={page.id}
              href={`/admin/pages/${page.slug}`}
              className="group flex flex-col rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-gold-600">
                  <FileText className="h-5 w-5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted/40 transition group-hover:text-gold-600" />
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-navy">
                {PAGE_LABELS[page.slug] ?? page.title}
              </h2>
              <p className="mt-0.5 text-[0.68rem] text-muted">/{page.slug === "home" ? "" : page.slug}</p>
              <div className="mt-3 flex items-center gap-2 text-[0.65rem] font-semibold text-muted">
                <span className="rounded-full bg-cream px-2 py-0.5">{page.sections.length} sections</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{visible} visible</span>
              </div>
              <p className="mt-3 text-[0.65rem] text-muted">Updated {formatDateTime(page.updatedAt)}</p>
            </Link>
          );
        })}
      </div>

      <div className="rounded-2xl border border-line bg-cream-50 p-5 text-xs leading-6 text-muted">
        <p className="font-bold text-navy">Tip: preview before you publish</p>
        <p className="mt-1">
          Save a section, then open the public page in another tab to check how it looks. Sections can be hidden without
          deleting their content.
        </p>
      </div>
    </div>
  );
}
