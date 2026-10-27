/** Derive the banner state shown in the admin announcements list. */
export function announcementState(announcement: {
  enabled: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
}): { label: string; style: string } {
  const now = new Date();
  if (!announcement.enabled) return { label: "Off", style: "bg-slate-100 text-slate-600" };
  if (announcement.startsAt && announcement.startsAt > now) return { label: "Scheduled", style: "bg-blue-50 text-blue-700" };
  if (announcement.endsAt && announcement.endsAt < now) return { label: "Expired", style: "bg-amber-50 text-amber-700" };
  return { label: "Live", style: "bg-emerald-50 text-emerald-700" };
}
