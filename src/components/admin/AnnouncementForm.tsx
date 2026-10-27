import { ActionForm } from "@/components/admin/ActionForm";
import { saveAnnouncement } from "@/app/actions/admin-content";
import type { Announcement } from "@prisma/client";

function toLocalInput(date: Date | null | undefined): string {
  if (!date) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AnnouncementForm({ announcement }: { announcement?: Announcement }) {
  return (
    <ActionForm
      action={saveAnnouncement}
      submitLabel={announcement ? "Save announcement" : "Create announcement"}
      className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      {announcement ? <input type="hidden" name="id" value={announcement.id} /> : null}

      <div>
        <label htmlFor="title" className="admin-label">
          Internal title *
        </label>
        <input
          id="title"
          name="title"
          defaultValue={announcement?.title}
          required
          maxLength={160}
          className="admin-input"
          placeholder="e.g. Admission enquiries open"
        />
        <p className="mt-1 text-[0.65rem] text-muted">Used only in the admin list to help you identify this notice.</p>
      </div>

      <div>
        <label htmlFor="message" className="admin-label">
          Banner message *
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          defaultValue={announcement?.message}
          required
          maxLength={500}
          className="admin-textarea"
          placeholder="Short message shown in the gold bar at the top of every public page."
        />
        <p className="mt-1 text-[0.65rem] text-muted">Keep it short — a single sentence works best on mobile.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="linkLabel" className="admin-label">
            Link label
          </label>
          <input
            id="linkLabel"
            name="linkLabel"
            defaultValue={announcement?.linkLabel ?? ""}
            maxLength={60}
            className="admin-input"
            placeholder="e.g. Read more"
          />
        </div>
        <div>
          <label htmlFor="linkUrl" className="admin-label">
            Link URL
          </label>
          <input
            id="linkUrl"
            name="linkUrl"
            defaultValue={announcement?.linkUrl ?? ""}
            maxLength={500}
            className="admin-input"
            placeholder="/admissions or /news/…"
          />
        </div>
      </div>

      <div className="grid gap-4 rounded-xl border border-line bg-cream-50 p-4 sm:grid-cols-2">
        <div>
          <label htmlFor="startsAt" className="admin-label">
            Start showing (optional)
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            defaultValue={toLocalInput(announcement?.startsAt)}
            className="admin-input"
          />
        </div>
        <div>
          <label htmlFor="endsAt" className="admin-label">
            Stop showing (optional)
          </label>
          <input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            defaultValue={toLocalInput(announcement?.endsAt)}
            className="admin-input"
          />
        </div>
        <p className="text-[0.65rem] leading-5 text-muted sm:col-span-2">
          Leave both blank to show the banner until you switch it off. A start or end date is optional and uses the
          server&apos;s local time.
        </p>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-line p-4">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={announcement?.enabled ?? false}
          className="mt-0.5 h-4 w-4 rounded border-line"
        />
        <span>
          <span className="block text-sm font-bold text-navy">Show this banner on the public website</span>
          <span className="mt-0.5 block text-[0.68rem] leading-5 text-muted">
            Only one announcement is live at a time. Saving this as enabled switches off any other active banner.
          </span>
        </span>
      </label>
    </ActionForm>
  );
}
