import Link from "next/link";
import { ArrowUpRight, Newspaper, Plus } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteNewsPost } from "@/app/actions/admin-content";
import { formatDate, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
  ARCHIVED: "bg-slate-100 text-slate-600",
};

export default async function AdminNewsPage() {
  await requireCapability("news:write");
  const posts = await prisma.newsPost.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">News &amp; updates</h1>
          <p className="mt-1 text-sm text-muted">
            Publish verified school notices, events and stories. Drafts stay private until you publish them.
          </p>
        </div>
        <Link href="/admin/news/new" className="admin-btn-gold">
          <Plus className="h-4 w-4" /> New article
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {posts.length ? (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Headline</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Published</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td className="max-w-[22rem]">
                      <p className="truncate font-semibold text-navy">{post.title}</p>
                      <p className="truncate text-[0.68rem] text-muted">/news/{post.slug}</p>
                    </td>
                    <td className="text-xs text-muted">{post.category ?? "—"}</td>
                    <td>
                      <span className={`badge ${STATUS_STYLES[post.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {post.status.toLowerCase()}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDate(post.publishedAt)}</td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(post.updatedAt)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/news/${post.id}`} className="admin-btn-outline !px-2.5 !py-1.5 text-xs">
                          Edit <ArrowUpRight className="h-3 w-3" />
                        </Link>
                        <ActionButton
                          action={deleteNewsPost}
                          id={post.id}
                          label="Delete"
                          confirmMessage={`Delete “${post.title}”? This cannot be undone.`}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cream text-gold-600">
              <Newspaper className="h-6 w-6" />
            </span>
            <p className="mt-3 font-display text-lg font-bold text-navy">No articles yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              When the school has a verified notice or event to share, create it here. The news section stays hidden on the
              home page until at least one article is published.
            </p>
            <Link href="/admin/news/new" className="admin-btn mt-5">
              <Plus className="h-4 w-4" /> Write the first article
            </Link>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-cream-50 p-5 text-xs leading-6 text-muted">
        <p className="font-bold text-navy">Publishing standard</p>
        <p className="mt-1">
          Only publish information the school has approved. Do not invent dates, results, awards, fees or testimonials.
          If a detail is not confirmed, leave it out or ask the school office first.
        </p>
      </div>
    </div>
  );
}
