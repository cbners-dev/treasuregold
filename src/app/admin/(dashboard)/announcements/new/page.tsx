import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { AnnouncementForm } from "@/components/admin/AnnouncementForm";

export const dynamic = "force-dynamic";

export default async function NewAnnouncementPage() {
  await requireCapability("announcements:write");

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/announcements" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All announcements
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">New announcement</h1>
        <p className="mt-1 text-sm text-muted">
          The banner appears on every public page. Keep the message factual and short.
        </p>
      </div>
      <AnnouncementForm />
    </div>
  );
}
