import Link from "next/link";
import Image from "next/image";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveEvent } from "@/app/actions/admin-events";
import { EVENT_CATEGORIES } from "@/lib/constants";
import { toDateTimeLocalValue } from "@/lib/utils";
import type { Event } from "@prisma/client";

export function EventForm({ event }: { event?: Event }) {
  return (
    <ActionForm
      action={saveEvent}
      submitLabel={event ? "Save event" : "Create event"}
      className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      {event ? <input type="hidden" name="id" value={event.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="title" className="admin-label">
            Event title *
          </label>
          <input
            id="title"
            name="title"
            defaultValue={event?.title}
            required
            className="admin-input"
            placeholder="e.g. First term parents' meeting"
          />
        </div>
        <div>
          <label htmlFor="slug" className="admin-label">
            URL slug
          </label>
          <input
            id="slug"
            name="slug"
            defaultValue={event?.slug}
            className="admin-input"
            placeholder="leave blank to generate from the title"
          />
          <p className="mt-1 text-[0.65rem] text-muted">Public page: /events/&lt;slug&gt;</p>
        </div>
      </div>

      <div>
        <label htmlFor="summary" className="admin-label">
          Short summary <span className="font-normal normal-case tracking-normal text-muted">— shown on cards (optional)</span>
        </label>
        <textarea
          id="summary"
          name="summary"
          rows={2}
          maxLength={400}
          defaultValue={event?.summary ?? ""}
          className="admin-textarea"
          placeholder="One or two sentences that help parents decide whether to attend."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="startsAt" className="admin-label">
            Starts *
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            required
            defaultValue={toDateTimeLocalValue(event?.startsAt)}
            className="admin-input"
          />
        </div>
        <div>
          <label htmlFor="endsAt" className="admin-label">
            Ends
          </label>
          <input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            defaultValue={toDateTimeLocalValue(event?.endsAt)}
            className="admin-input"
          />
        </div>
        <div>
          <label htmlFor="status" className="admin-label">
            Status
          </label>
          <select id="status" name="status" defaultValue={event?.status ?? "DRAFT"} className="admin-select">
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="location" className="admin-label">
            Venue
          </label>
          <input
            id="location"
            name="location"
            defaultValue={event?.location ?? ""}
            className="admin-input"
            placeholder="e.g. School assembly hall, Igoba"
          />
        </div>
        <div>
          <label htmlFor="category" className="admin-label">
            Category
          </label>
          <input
            id="category"
            name="category"
            list="event-categories"
            defaultValue={event?.category ?? ""}
            className="admin-input"
            placeholder="School event"
          />
          <datalist id="event-categories">
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold text-navy">
          <input type="checkbox" name="allDay" defaultChecked={event?.allDay} className="h-4 w-4 accent-[#D6A51D]" />
          All-day event (hides times on the public page)
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold text-navy">
          <input type="checkbox" name="featured" defaultChecked={event?.featured} className="h-4 w-4 accent-[#D6A51D]" />
          Feature this event (pinned first on upcoming lists)
        </label>
      </div>

      <div>
        <label htmlFor="description" className="admin-label">
          Full details
        </label>
        <textarea
          id="description"
          name="description"
          rows={7}
          defaultValue={event?.description ?? ""}
          className="admin-textarea"
          placeholder={"Add anything parents need to know.\n\nLeave a blank line between paragraphs."}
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
            defaultValue={event?.imageUrl ?? ""}
            className="admin-input"
            placeholder="/images/school-gathering.jpg or /media/..."
          />
          <p className="mt-1 text-[0.65rem] text-muted">
            Upload photos in the{" "}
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
            defaultValue={event?.imageAlt ?? ""}
            className="admin-input"
            placeholder="Describe the photograph for screen readers"
          />
        </div>
      </div>

      {event?.imageUrl ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-cream-50 p-3">
          <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-navy">
            <Image src={event.imageUrl} alt="" fill sizes="80px" className="object-cover" />
          </span>
          <p className="min-w-0 break-all text-[0.68rem] text-muted">{event.imageUrl}</p>
        </div>
      ) : null}
    </ActionForm>
  );
}
