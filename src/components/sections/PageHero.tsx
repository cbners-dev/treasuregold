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
        className="pointer-events-none absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl"
        aria-hidden="true"
      />
      <svg
        className="pointer-events-none absolute -right-20 -top-10 h-[26rem] w-[26rem] text-gold/20"
        viewBox="0 0 400 400"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="200" cy="200" r="198" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="200" r="150" stroke="currentColor" strokeWidth="1" strokeDasharray="4 8" />
        <circle cx="200" cy="200" r="100" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="container-x relative py-14 sm:py-20 lg:py-24">
        <div className={image ? "grid items-center gap-10 lg:grid-cols-12" : "max-w-3xl"}>
          <div className={image ? "lg:col-span-7" : ""}>
            <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[0.72rem] text-white/50">
              <Link href="/" className="transition hover:text-gold">
                Home
              </Link>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="text-gold">{breadcrumb ?? title}</span>
            </nav>
            <Reveal>
              <p className="inline-flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.24em] text-gold">
                <span className="h-px w-8 bg-gold" />
                {eyebrow}
              </p>
              <h1 className="mt-4 font-display text-[2.35rem] font-bold leading-[1.08] text-white sm:text-5xl lg:text-[3.5rem]">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-5 max-w-xl text-base leading-8 text-white/70 sm:text-lg">{subtitle}</p>
              ) : null}
              {children ? <div className="mt-7">{children}</div> : null}
            </Reveal>
          </div>

          {image ? (
            <div className="lg:col-span-5">
              <Reveal delay={0.12} className="relative mx-auto max-w-md">
                <div className="absolute -inset-3 rounded-[2.2rem] border border-gold/25" aria-hidden="true" />
                <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-navy-800 shadow-2xl">
                  <Image
                    src={image}
                    alt={imageAlt ?? ""}
                    fill
                    sizes="(min-width: 1024px) 420px, 90vw"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-transparent" aria-hidden="true" />
                </div>
              </Reveal>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
