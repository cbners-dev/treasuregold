import Link from "next/link";
import { ArrowUpRight, Megaphone, Plus } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteAnnouncement } from "@/app/actions/admin-content";
import { announcementState } from "@/lib/announcements";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  await requireCapability("announcements:write");
  const announcements = await prisma.announcement.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Announcements</h1>
          <p className="mt-1 text-sm text-muted">
            A single-line banner at the top of every public page. Use it for genuine, time-sensitive school notices.
          </p>
        </div>
        <Link href="/admin/announcements/new" className="admin-btn-gold">
          <Plus className="h-4 w-4" /> New announcement
        </Link>
      </div>

      {announcements.length ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Announcement</th>
                  <th>Status</th>
                  <th>Window</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {announcements.map((announcement) => {
                  const state = announcementState(announcement);
                  return (
                    <tr key={announcement.id}>
                      <td className="max-w-[28rem]">
                        <p className="font-semibold text-navy">{announcement.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">{announcement.message}</p>
                      </td>
                      <td>
                        <span className={`badge ${state.style}`}>{state.label}</span>
                      </td>
                      <td className="whitespace-nowrap text-xs text-muted">
                        {announcement.startsAt ? formatDateTime(announcement.startsAt) : "—"}
                        <span className="px-1">→</span>
                        {announcement.endsAt ? formatDateTime(announcement.endsAt) : "—"}
                      </td>
                      <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(announcement.updatedAt)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/admin/announcements/${announcement.id}`} className="admin-btn-outline !px-2.5 !py-1.5 text-xs">
                            Edit <ArrowUpRight className="h-3 w-3" />
                          </Link>
                          <ActionButton
                            action={deleteAnnouncement}
                            id={announcement.id}
                            label="Delete"
                            confirmMessage={`Delete “${announcement.title}”?`}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-white px-6 py-14 text-center shadow-soft">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cream text-gold-600">
            <Megaphone className="h-6 w-6" />
          </span>
          <p className="mt-3 font-display text-lg font-bold text-navy">No announcements</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            When the school has a verified notice — such as an open admission window — create it here. It will not appear
            until you enable it.
          </p>
          <Link href="/admin/announcements/new" className="admin-btn mt-5">
            <Plus className="h-4 w-4" /> Create an announcement
          </Link>
        </div>
      )}
    </div>
  );
}
