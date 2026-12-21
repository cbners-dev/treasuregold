import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays, Clock, MapPin } from "lucide-react";
import type { Event } from "@prisma/client";
import { eventDay, formatEventRange } from "@/lib/utils";

export function EventCard({ event, compact = false }: { event: Event; compact?: boolean }) {
  const { day, month, weekday } = eventDay(event.startsAt);
  const isPast = event.startsAt.getTime() < Date.now();

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/40 hover:shadow-lift">
      {event.imageUrl && !compact ? (
        <div className="relative aspect-[16/9] overflow-hidden bg-cream-100">
          <Image
            src={event.imageUrl}
            alt={event.imageAlt ?? event.title}
            fill
            sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-700 ease-out group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/40 via-transparent to-transparent" aria-hidden="true" />
          <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-navy/90 px-3 py-1.5 text-[0.62rem] font-bold uppercase tracking-wider text-gold backdrop-blur transition-colors duration-300 group-hover:bg-navy">
            <CalendarDays className="h-3.5 w-3.5" /> {weekday}
          </span>
        </div>
      ) : null}

      <div className="flex flex-1 gap-4 p-5 sm:p-6">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-cream-100 text-center ring-1 ring-gold/20 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:bg-navy group-hover:ring-gold/50">
          <span className="font-display text-2xl font-bold leading-none text-navy transition-colors duration-300 group-hover:text-gold">{day}</span>
          <span className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.16em] text-gold-600 transition-colors duration-300 group-hover:text-gold-200">{month}</span>
        </div>

        <div className="min-w-0 flex-1">
          {event.category ? (
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-600">{event.category}</p>
          ) : null}
          <h3 className="mt-1 font-display text-lg font-bold leading-snug text-navy">
            <Link href={`/events/${event.slug}`} className="transition-colors duration-300 hover:text-gold-600 group-hover:text-gold-600">
              {event.title}
            </Link>
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.72rem] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-gold-600" />
              {formatEventRange(event.startsAt, event.endsAt, event.allDay)}
            </span>
            {event.location ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-gold-600" />
                {event.location}
              </span>
            ) : null}
          </div>

          {event.summary && !compact ? (
            <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink/70">{event.summary}</p>
          ) : null}

          <Link
            href={`/events/${event.slug}`}
            className="link-arrow mt-3 text-xs group-hover:text-gold-600"
            aria-label={`View details for ${event.title}`}
          >
            {isPast ? "View event" : "Event details"}
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
      <span
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold via-gold-400 to-gold transition-transform duration-500 group-hover:scale-x-100"
        aria-hidden="true"
      />
    </article>
  );
}
