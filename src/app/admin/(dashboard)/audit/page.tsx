import Link from "next/link";
import { ScrollText, Search } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;

const ACTION_LABELS: Record<string, string> = {
  "page_section.updated": "Page section updated",
  "page.seo_updated": "Page SEO updated",
  "section_item.created": "Section item added",
  "section_item.updated": "Section item updated",
  "section_item.deleted": "Section item removed",
  "section_item.reordered": "Section items reordered",
  "programme.created": "Programme created",
  "programme.updated": "Programme updated",
  "programme.deleted": "Programme deleted",
  "news.created": "Article created",
  "news.updated": "Article updated",
  "news.deleted": "Article deleted",
  "gallery.created": "Gallery photo added",
  "gallery.updated": "Gallery photo updated",
  "gallery.uploaded": "Gallery photo uploaded",
  "gallery.published": "Gallery photo published",
  "gallery.unpublished": "Gallery photo hidden",
  "gallery.deleted": "Gallery photo deleted",
  "announcement.created": "Announcement created",
  "announcement.updated": "Announcement updated",
  "announcement.deleted": "Announcement deleted",
  "media.uploaded": "Image uploaded",
  "media.alt_updated": "Image alt text updated",
  "media.deleted": "Image deleted",
  "settings.updated": "School settings updated",
  "user.created": "Staff account created",
  "user.updated": "Staff account updated",
  "user.enabled": "Staff account reactivated",
  "user.disabled": "Staff account deactivated",
  "enquiry.updated": "Enquiry updated",
  "enquiry.created": "Admission enquiry received",
  "enquiry_note.deleted": "Enquiry note deleted",
  "contact_message.updated": "Message status updated",
  "contact_message.created": "Contact message received",
  "auth.login": "Staff signed in",
  "auth.login_failed": "Failed sign-in attempt",
  "auth.logout": "Staff signed out",
};

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireCapability("audit:read");
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const where = q
    ? {
        OR: [
          { action: { contains: q } },
          { entityType: { contains: q } },
          { actor: { name: { contains: q } } },
        ],
      }
    : {};

  const [total, entries] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { actor: { select: { name: true, email: true } } },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">Audit log</h1>
        <p className="mt-1 text-sm text-muted">
          {total} recorded action{total === 1 ? "" : "s"}. Every content change, sign-in and enquiry update is recorded with
          the staff member responsible.
        </p>
      </div>

      <form method="get" className="rounded-2xl border border-line bg-white p-4 shadow-soft">
        <label htmlFor="q" className="admin-label">
          Search actions, entities or staff
        </label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="q"
              name="q"
              defaultValue={q}
              className="admin-input pl-9"
              placeholder="e.g. news, settings, AdmissionEnquiry, a staff name"
            />
          </div>
          <button type="submit" className="admin-btn">
            Search
          </button>
          {q ? (
            <Link href="/admin/audit" className="admin-btn-outline">
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {entries.length ? (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Staff member</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(entry.createdAt)}</td>
                    <td>
                      <p className="text-xs font-semibold text-navy">{ACTION_LABELS[entry.action] ?? entry.action}</p>
                      <p className="text-[0.62rem] text-muted">{entry.action}</p>
                    </td>
                    <td className="text-xs text-muted">
                      {entry.entityType}
                      {entry.entityId ? <span className="block truncate text-[0.62rem] text-muted/70">{entry.entityId}</span> : null}
                    </td>
                    <td className="text-xs text-muted">
                      {entry.actor ? (
                        <>
                          <span className="block font-semibold text-navy">{entry.actor.name}</span>
                          <span className="block text-[0.62rem]">{entry.actor.email}</span>
                        </>
                      ) : (
                        "Public website"
                      )}
                    </td>
                    <td className="max-w-[16rem]">
                      {entry.safeMetadata ? (
                        <details>
                          <summary className="cursor-pointer text-[0.65rem] font-semibold text-navy">View</summary>
                          <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded bg-cream-50 p-2 text-[0.6rem] leading-4 text-muted">
                            {entry.safeMetadata}
                          </pre>
                        </details>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cream text-gold-600">
              <ScrollText className="h-6 w-6" />
            </span>
            <p className="mt-3 font-display text-lg font-bold text-navy">
              {q ? "No actions match that search" : "No activity recorded yet"}
            </p>
            <p className="mt-1 text-sm text-muted">
              {q ? "Try a different term or clear the search." : "Actions will appear here as staff use the dashboard."}
            </p>
          </div>
        )}
      </div>

      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-3" aria-label="Audit pagination">
          <p className="text-xs text-muted">
            Page {page} of {pages}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link
                href={`/admin/audit?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) }).toString()}`}
                className="admin-btn-outline !py-1.5 text-xs"
              >
                Previous
              </Link>
            ) : null}
            {page < pages ? (
              <Link
                href={`/admin/audit?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) }).toString()}`}
                className="admin-btn-outline !py-1.5 text-xs"
              >
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}

      <div className="rounded-2xl border border-line bg-cream-50 p-5 text-xs leading-6 text-muted">
        <p className="font-bold text-navy">What is not recorded</p>
        <p className="mt-1">
          The audit log stores safe metadata such as titles and statuses. It never stores parent phone numbers, enquiry
          messages, passwords or authentication cookies.
        </p>
      </div>
    </div>
  );
}
