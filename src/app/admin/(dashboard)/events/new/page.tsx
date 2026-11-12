import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { EventForm } from "@/components/admin/EventForm";

export const dynamic = "force-dynamic";

export default async function NewEventPage() {
  await requireCapability("content:write");

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/events" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All events
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">New event</h1>
        <p className="mt-1 text-sm text-muted">
          Save as a draft while details are being confirmed, then switch to Published when the school approves it.
        </p>
      </div>
      <EventForm />
      <p className="flex items-center gap-2 text-xs text-muted">
        <Plus className="h-3.5 w-3.5 text-gold-600" />
        Published events appear at <span className="font-semibold text-navy">/events</span> and, when upcoming, on the home
        page.
      </p>
    </div>
  );
}
