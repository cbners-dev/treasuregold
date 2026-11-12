import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, CalendarPlus, Clock, MapPin } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { EventCard } from "@/components/cards/EventCard";
import { getEventBySlug, getEvents, getSettings } from "@/lib/content";
import { formatEventDate, formatEventRange, formatPhone, toParagraphs } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [event, settings] = await Promise.all([getEventBySlug(slug), getSettings()]);
  if (!event) return { title: "Event not found" };
  return {
    title: event.title,
    description: event.summary ?? `An event at ${settings.schoolName} on ${formatEventDate(event.startsAt)}.`,
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      title: event.title,
      description: event.summary ?? undefined,
      type: "article",
      ...(event.imageUrl ? { images: [{ url: event.imageUrl, alt: event.imageAlt ?? event.title }] } : {}),
    },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  const [event, settings, upcoming] = await Promise.all([
    getEventBySlug(slug),
    getSettings(),
    getEvents({ from: "upcoming", limit: 4 }),
  ]);
  if (!event) notFound();

  const paragraphs = toParagraphs(event.description);
  const isPast = event.startsAt.getTime() < Date.now();
  const related = upcoming.filter((entry) => entry.id !== event.id).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    startDate: event.startsAt.toISOString(),
    ...(event.endsAt ? { endDate: event.endsAt.toISOString() } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    description: event.summary ?? paragraphs[0] ?? undefined,
    ...(event.location
      ? {
          location: {
            "@type": "Place",
            name: event.location,
            address: settings.address,
          },
        }
      : {}),
    organizer: { "@type": "School", name: settings.schoolName, url: process.env.NEXT_PUBLIC_SITE_URL },
    url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/events/${event.slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <PageHero
        eyebrow={event.category ?? "School event"}
        title={event.title}
        subtitle={event.summary ?? undefined}
        breadcrumb="Events"
        image={event.imageUrl}
        imageAlt={event.imageAlt ?? event.title}
      >
        <div className="flex flex-wrap gap-3">
          {!isPast ? (
            <a href={`/events/${event.slug}/calendar.ics`} className="btn-primary">
              <CalendarPlus className="h-4 w-4" /> Add to calendar
            </a>
          ) : null}
          <Link href="/events" className="btn-ghost-light">
            <ArrowLeft className="h-4 w-4" /> All events
          </Link>
        </div>
      </PageHero>

      <section className="section bg-white">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-8">
              <Reveal>
                <div className="grid gap-3 rounded-3xl border border-line bg-cream-50 p-5 sm:grid-cols-3 sm:p-6">
                  <div className="flex items-start gap-3">
                    <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                    <div>
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted">Date</p>
                      <p className="mt-0.5 text-sm font-semibold text-navy">{formatEventDate(event.startsAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                    <div>
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted">Time</p>
                      <p className="mt-0.5 text-sm font-semibold text-navy">
                        {formatEventRange(event.startsAt, event.endsAt, event.allDay)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                    <div>
                      <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-muted">Venue</p>
                      <p className="mt-0.5 text-sm font-semibold text-navy">{event.location ?? settings.address}</p>
                    </div>
                  </div>
                </div>
              </Reveal>

              {paragraphs.length ? (
                <Reveal delay={0.06} className="prose-school mt-8">
                  {paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </Reveal>
              ) : (
                <Reveal delay={0.06}>
                  <p className="mt-8 text-sm leading-7 text-muted">
                    The school has not added further details for this event. Please call the office if you need more
                    information.
                  </p>
                </Reveal>
              )}

              {event.imageUrl ? (
                <Reveal delay={0.1} className="mt-8">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-cream-100 shadow-soft">
                    <Image
                      src={event.imageUrl}
                      alt={event.imageAlt ?? event.title}
                      fill
                      sizes="(min-width: 1024px) 780px, 100vw"
                      className="object-cover"
                    />
                  </div>
                </Reveal>
              ) : null}
            </div>

            <aside className="lg:col-span-4">
              <Reveal delay={0.08} className="space-y-4">
                <div className="rounded-3xl bg-navy p-6 text-white shadow-lift">
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">Admissions</p>
                  <h2 className="mt-2 font-display text-xl font-bold text-white">Thinking of joining us?</h2>
                  <p className="mt-2 text-sm leading-6 text-white/70">
                    Apply online and the school will contact you to discuss the next steps.
                  </p>
                  <Link href="/apply" className="btn-primary mt-4 w-full">
                    Apply online <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/admissions#enquiry" className="btn-ghost-light mt-2 w-full">
                    Ask a question
                  </Link>
                </div>

                <div className="rounded-3xl border border-line bg-white p-6">
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Need directions?</p>
                  <p className="mt-2 text-sm leading-6 text-ink/75">{settings.address}</p>
                  <p className="mt-3 text-sm font-semibold text-navy">Call {formatPhone(settings.phonePrimary)}</p>
                  <p className="text-xs text-muted">Please call before visiting so the team can receive you.</p>
                </div>
              </Reveal>
            </aside>
          </div>

          {related.length ? (
            <div className="mt-16 border-t border-line pt-12">
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-navy">More upcoming events</h2>
                <Link href="/events" className="link-arrow text-xs">
                  All events <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {related.map((entry) => (
                  <EventCard key={entry.id} event={entry} compact />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
