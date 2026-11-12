import { getEventBySlug, getSettings } from "@/lib/content";

export const dynamic = "force-dynamic";

function icsDate(date: Date): string {
  return `${date.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;
}

function icsDay(date: Date): string {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const [event, settings] = await Promise.all([getEventBySlug(slug), getSettings()]);
  if (!event) return new Response("Event not found", { status: 404 });

  const end = event.endsAt ?? new Date(event.startsAt.getTime() + 60 * 60 * 1000);
  const description = [event.summary, event.description].filter(Boolean).join("\n\n");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Treasure-Gold Academy//Events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@treasuregoldacademy.com`,
    `DTSTAMP:${icsDate(new Date())}`,
    event.allDay ? `DTSTART;VALUE=DATE:${icsDay(event.startsAt)}` : `DTSTART:${icsDate(event.startsAt)}`,
    event.allDay ? `DTEND;VALUE=DATE:${icsDay(new Date(end.getTime() + 24 * 60 * 60 * 1000))}` : `DTEND:${icsDate(end)}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(description || event.title)}`,
    `LOCATION:${escapeText(event.location ?? settings.address)}`,
    `URL:${siteUrl}/events/${event.slug}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="event-${event.slug}.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
