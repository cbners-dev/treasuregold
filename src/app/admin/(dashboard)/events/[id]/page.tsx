import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { EventForm } from "@/components/admin/EventForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteEvent } from "@/app/actions/admin-events";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability("content:write");
  const { id } = await params;
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) notFound();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/events" className="link-arrow">
            <ArrowLeft className="h-4 w-4" /> All events
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-navy">{event.title}</h1>
          <p className="mt-1 text-sm text-muted">Last updated {formatDateTime(event.updatedAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/events/${event.slug}`} target="_blank" rel="noopener noreferrer" className="admin-btn-outline">
            View page <ExternalLink className="h-4 w-4" />
          </Link>
          <ActionButton
            action={deleteEvent}
            id={event.id}
            label="Delete event"
            confirmMessage={`Delete “${event.title}”? This cannot be undone.`}
          />
        </div>
      </div>
      <EventForm event={event} />
    </div>
  );
}
