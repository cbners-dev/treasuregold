import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

export function PageHero({
  eyebrow,
  title,
  subtitle,
  image,
  imageAlt,
  breadcrumb,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  image?: string | null;
  imageAlt?: string | null;
  breadcrumb?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-navy text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-30" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl motion-safe:animate-float-slow"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-navy-700/40 blur-3xl"
        aria-hidden="true"
      />
      <svg
        className="pointer-events-none absolute -right-20 -top-10 h-[22rem] w-[22rem] text-gold/20 motion-safe:animate-float-slow sm:h-[26rem] sm:w-[26rem]"
        viewBox="0 0 400 400"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="200" cy="200" r="198" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" />
        <circle cx="200" cy="200" r="100" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="container-x relative py-10 sm:py-14 lg:py-16">
        <div className={image ? "grid items-center gap-8 lg:grid-cols-12 lg:gap-10" : "max-w-3xl"}>
          <div className={image ? "lg:col-span-7" : ""}>
            <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[0.7rem] text-white/50 sm:mb-5 sm:text-xs">
              <Link href="/" className="transition-colors hover:text-gold">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="text-gold">{breadcrumb ?? title}</span>
            </nav>
            <Reveal>
              <p className="inline-flex items-center gap-2.5 text-[0.64rem] font-bold uppercase tracking-[0.22em] text-gold sm:gap-3 sm:text-[0.7rem] sm:tracking-[0.24em]">
                <span className="h-px w-6 bg-gold sm:w-8" />
                {eyebrow}
              </p>
              <h1 className="mt-3 font-display text-[2rem] font-bold leading-[1.1] text-white sm:mt-4 sm:text-[2.9rem] sm:leading-[1.08] lg:text-[3.35rem]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-4 max-w-xl text-[0.95rem] leading-7 text-white/70 sm:mt-5 sm:text-lg sm:leading-8">{subtitle}</p>
              ) : null}
              {children ? <div className="mt-6 sm:mt-7">{children}</div> : null}
            </Reveal>
          </div>

          {image ? (
            <div className="lg:col-span-5">
              <Reveal delay={0.12} className="relative mx-auto max-w-md">
                <div className="absolute -inset-3 rounded-[2.2rem] border border-gold/25 motion-safe:animate-float-slow" aria-hidden="true" />
                <div className="group relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-navy-800 shadow-2xl">
                  <Image
                    src={image}
                    alt={imageAlt ?? ""}
                    fill
                    sizes="(min-width: 1024px) 420px, 90vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-safe:animate-slow-zoom"
                    priority
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-transparent transition-opacity duration-500 group-hover:opacity-75"
                    aria-hidden="true"
                  />
                </div>
              </Reveal>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
