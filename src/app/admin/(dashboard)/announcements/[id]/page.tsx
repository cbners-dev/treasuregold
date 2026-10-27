import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AnnouncementForm } from "@/components/admin/AnnouncementForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteAnnouncement } from "@/app/actions/admin-content";
import { announcementState } from "@/lib/announcements";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability("announcements:write");
  const { id } = await params;
  const announcement = await prisma.announcement.findUnique({ where: { id } });
  if (!announcement) notFound();

  const state = announcementState(announcement);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/announcements" className="link-arrow">
            <ArrowLeft className="h-4 w-4" /> All announcements
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-navy">{announcement.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className={`badge ${state.style}`}>{state.label}</span>
            Last updated {formatDateTime(announcement.updatedAt)}
          </p>
        </div>
        <ActionButton
          action={deleteAnnouncement}
          id={announcement.id}
          label="Delete announcement"
          confirmMessage={`Delete “${announcement.title}”?`}
        />
      </div>
      <AnnouncementForm announcement={announcement} />
    </div>
  );
}
