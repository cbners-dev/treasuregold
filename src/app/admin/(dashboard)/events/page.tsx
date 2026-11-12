import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plus } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteEvent } from "@/app/actions/admin-events";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
  ARCHIVED: "bg-slate-100 text-slate-600",
};

export default async function AdminEventsPage() {
  await requireCapability("content:write");
  const events = await prisma.event.findMany({ orderBy: { startsAt: "desc" } });
  const now = Date.now();
  const upcoming = events.filter((event) => event.startsAt.getTime() >= now && event.status === "PUBLISHED").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Events &amp; calendar</h1>
          <p className="mt-1 text-sm text-muted">
            {events.length} event{events.length === 1 ? "" : "s"} · {upcoming} published upcoming. Drafts stay private.
          </p>
        </div>
        <Link href="/admin/events/new" className="admin-btn-gold">
          <Plus className="h-4 w-4" /> New event
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {events.length ? (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Starts</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td className="max-w-[24rem]">
                      <p className="truncate font-semibold text-navy">{event.title}</p>
                      <p className="truncate text-[0.68rem] text-muted">
                        /events/{event.slug}
                        {event.location ? ` · ${event.location}` : ""}
                      </p>
                    </td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(event.startsAt)}</td>
                    <td className="text-xs text-muted">{event.category ?? "—"}</td>
                    <td>
                      <span className={`badge ${STATUS_STYLES[event.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {event.status.toLowerCase()}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(event.updatedAt)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/events/${event.id}`} className="admin-btn-outline !px-2.5 !py-1.5 text-xs">
                          Edit <ArrowUpRight className="h-3 w-3" />
                        </Link>
                        <ActionButton
                          action={deleteEvent}
                          id={event.id}
                          label="Delete"
                          confirmMessage={`Delete “${event.title}”? This cannot be undone.`}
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
              <CalendarDays className="h-6 w-6" />
            </span>
            <p className="mt-3 font-display text-lg font-bold text-navy">No events yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              Publish confirmed dates for open days, parents&apos; meetings, examinations and celebrations. The events
              section stays hidden on the home page until at least one upcoming event is published.
            </p>
            <Link href="/admin/events/new" className="admin-btn mt-5">
              <Plus className="h-4 w-4" /> Create the first event
            </Link>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-cream-50 p-5 text-xs leading-6 text-muted">
        <p className="font-bold text-navy">Only publish confirmed dates</p>
        <p className="mt-1">
          Do not invent term dates, examination schedules or holidays. If a date changes, update the event here and it
          will change on the public site immediately. Parents can also add published events to their own calendar.
        </p>
      </div>
    </div>
  );
}
