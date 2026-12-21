import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { EventCard } from "@/components/cards/EventCard";
import { getEvents, getSettings } from "@/lib/content";
import { cn, formatPhone, telHref } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: "Events & Calendar",
    description: `Upcoming events, activities and important dates at ${settings.schoolName}, Igoba, Akure North, Ondo State.`,
    alternates: { canonical: "/events" },
  };
}

type Props = { searchParams: Promise<{ view?: string }> };

export default async function EventsPage({ searchParams }: Props) {
  const [{ view }, settings, upcoming, past] = await Promise.all([
    searchParams,
    getSettings(),
    getEvents({ from: "upcoming" }),
    getEvents({ from: "past", limit: 12 }),
  ]);

  const active = view === "past" ? "past" : "upcoming";
  const events = active === "past" ? past : upcoming;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${settings.schoolName} events`,
    itemListElement: upcoming.slice(0, 10).map((event, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Event",
        name: event.title,
        startDate: event.startsAt.toISOString(),
        ...(event.endsAt ? { endDate: event.endsAt.toISOString() } : {}),
        ...(event.location ? { location: { "@type": "Place", name: event.location } } : {}),
        url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/events/${event.slug}`,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <PageHero
        eyebrow="Events & calendar"
        title="What's Happening at School"
        subtitle="Open days, parents' meetings, examinations, celebrations and other dates the school has confirmed."
        breadcrumb="Events"
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/apply" className="btn-primary">
            Apply online <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/contact" className="btn-ghost-light">
            Contact the school
          </Link>
        </div>
      </PageHero>

      <section className="section bg-white">
        <div className="container-x">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <Reveal>
              <SectionHeading
                eyebrow="School diary"
                title={active === "past" ? "Past Events" : "Upcoming Events"}
                description="Only events published by the school appear here. Dates can change — confirm with the school office."
              />
            </Reveal>
            <Reveal delay={0.06}>
              <div className="flex gap-2">
                {[
                  { key: "upcoming", label: "Upcoming", count: upcoming.length },
                  { key: "past", label: "Past", count: past.length },
                ].map((tab) => (
                  <Link
                    key={tab.key}
                    href={tab.key === "past" ? "/events?view=past" : "/events"}
                    className={cn(
                      "min-h-[2.5rem] rounded-full border px-4 py-2 text-xs font-bold transition-all duration-300 hover:-translate-y-0.5",
                      active === tab.key
                        ? "border-navy bg-navy text-white shadow-soft"
                        : "border-line bg-white text-navy hover:border-gold hover:bg-cream hover:shadow-soft"
                    )}
                  >
                    {tab.label} ({tab.count})
                  </Link>
                ))}
              </div>
            </Reveal>
          </div>

          {events.length ? (
            <div className="mt-8 grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event, index) => (
                <Reveal key={event.id} delay={Math.min(index * 0.05, 0.25)}>
                  <EventCard event={event} />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal className="mt-8">
              <div className="mx-auto max-w-2xl rounded-[2rem] border border-dashed border-line bg-cream-50 px-6 py-12 text-center">
                <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-gold-600 shadow-sm">
                  <CalendarDays className="h-6 w-6" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-bold text-navy">
                  {active === "past" ? "No past events to show" : "No upcoming events yet"}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">
                  The school publishes confirmed dates here as soon as they are ready. For term dates or an urgent
                  question, please call the school office.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <a href={telHref(settings.phonePrimary)} className="btn-navy btn-sm">
                    Call the school
                  </a>
                  <Link href="/news" className="btn-outline btn-sm">
                    Read school news
                  </Link>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      <section className="section-tight bg-cream-100">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-5 rounded-[1.75rem] border border-line bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Planning a visit?</p>
              <h2 className="mt-1 font-display text-xl font-bold text-navy sm:text-2xl">
                Come and see the school for yourself.
              </h2>
              <p className="mt-1 text-sm text-muted">
                Call {formatPhone(settings.phonePrimary)} to arrange a visit around an event or on a normal school day.
              </p>
            </div>
            <Link href="/contact" className="btn-navy btn-sm shrink-0">
              Contact us <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
