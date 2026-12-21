import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, LogIn, MessageCircle, Phone, Quote } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Icon } from "@/components/ui/Icon";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { AdmissionCta } from "@/components/sections/AdmissionCta";
import { ProgrammeCard } from "@/components/cards/ProgrammeCard";
import { NewsCard } from "@/components/cards/NewsCard";
import { EventCard } from "@/components/cards/EventCard";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import {
  getEvents,
  getGallery,
  getNews,
  getPageBySlug,
  getProgrammes,
  getSettings,
  toSectionMap,
} from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE, telHref, whatsappHref } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("home"), getSettings()]);
  return {
    title: page?.seoTitle ?? "Treasure-Gold Academy | Growing Bright Minds. Building Godly Character.",
    description: page?.seoDescription ?? settings.defaultSeoDescription,
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [page, settings, programmes, gallery, news, events] = await Promise.all([
    getPageBySlug("home"),
    getSettings(),
    getProgrammes(),
    getGallery(),
    getNews({ limit: 3 }),
    getEvents({ from: "upcoming", limit: 3 }),
  ]);

  const sections = toSectionMap(page?.sections);
  const hero = sections.hero;
  const promises = sections.promises;
  const welcome = sections.welcome;
  const programmesSection = sections.programmes;
  const why = sections.why;
  const motto = sections.motto;
  const gallerySection = sections.gallery;
  const newsSection = sections.news;

  const heading = hero?.heading ?? "Growing Bright Minds. Building Godly Character.";
  const headingParts = heading.split(/(?<=\.)\s+/);
  const firstLine = headingParts[0] ?? heading;
  const secondLine = headingParts.slice(1).join(" ");

  const heroImage = hero?.imageUrl ?? "/images/students-group.jpg";
  const welcomeImage = welcome?.imageUrl ?? "/images/school-gathering.jpg";
  const whyImage = why?.imageUrl ?? "/images/computer-room.jpg";
  const whySecondary = gallery.find((image) => image.imageUrl !== whyImage)?.imageUrl ?? "/images/classroom-activity.jpg";
  const previewImages = (gallery.filter((image) => image.featured).length >= 3
    ? gallery.filter((image) => image.featured)
    : gallery
  )
    .slice(0, 4)
    .map((image) => ({
      id: image.id,
      imageUrl: image.imageUrl,
      altText: image.altText,
      caption: image.caption,
      category: image.category,
    }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "School",
    name: settings.schoolName,
    motto: settings.motto,
    description: settings.defaultSeoDescription,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Igoba",
      addressRegion: "Ondo State",
      addressCountry: "NG",
      streetAddress: settings.address,
    },
    telephone: [settings.phonePrimary, settings.phoneSecondary].filter(Boolean),
    url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative overflow-hidden bg-cream">
        <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-40" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-gold/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-navy/5 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-x relative pb-20 pt-8 sm:pb-24 sm:pt-12 lg:pb-28 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-6 xl:col-span-6">
              <Reveal>
                <p className="inline-flex items-center gap-2.5 rounded-full border border-gold/40 bg-white/75 px-3.5 py-1.5 text-[0.58rem] font-bold uppercase tracking-[0.18em] text-gold-600 shadow-sm sm:gap-3 sm:px-4 sm:text-[0.66rem] sm:tracking-[0.2em]">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-gold opacity-70 motion-safe:animate-ping" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold" />
                  </span>
                  {hero?.eyebrow ?? "Welcome to Treasure-Gold Academy"}
                </p>
              </Reveal>

              <Reveal delay={0.06}>
                <h1 className="mt-4 font-display text-[2.15rem] font-bold leading-[1.08] tracking-[-0.01em] text-navy min-[420px]:text-[2.45rem] sm:mt-5 sm:text-[3.2rem] sm:leading-[1.05] lg:text-[3.4rem] xl:text-[3.8rem]">
                  {firstLine}
                  {secondLine ? (
                    <>
                      {" "}
                      <span className="relative inline-block italic text-gradient-gold motion-safe:animate-gradient-x">
                        {secondLine}
                        <svg
                          className="absolute -bottom-2 left-0 h-3 w-full text-gold/50"
                          viewBox="0 0 200 12"
                          preserveAspectRatio="none"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path d="M2 9C40 3 90 2 198 6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                      </span>
                    </>
                  ) : null}
                </h1>
              </Reveal>

              <Reveal delay={0.12}>
                <p className="mt-5 max-w-xl text-[0.97rem] leading-7 text-ink/75 sm:mt-6 sm:text-lg sm:leading-8">
                  {hero?.subheading ??
                    "A caring learning community committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow."}
                </p>
              </Reveal>

              <Reveal delay={0.18}>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link href={hero?.buttonUrl ?? "/admissions"} className="btn-primary w-full sm:w-auto">
                    {hero?.buttonLabel ?? "Enquire About Admission"} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href={hero?.secondaryUrl ?? "/about"} className="btn-outline w-full sm:w-auto">
                    {hero?.secondaryLabel ?? "Explore Our School"}
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={0.22}>
                <Link
                  href="/portal/login"
                  className="group mt-5 flex items-center gap-3 rounded-2xl border border-navy/10 bg-white/85 px-4 py-3 shadow-soft backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-lift"
                  aria-label="Open the school portal login"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">
                    <LogIn className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.85rem] font-bold leading-tight text-navy">School Portal Login</span>
                    <span className="block text-[0.7rem] leading-snug text-muted">
                      Quick access for students, parents, teachers &amp; staff
                    </span>
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 pl-2 text-xs font-bold text-gold-600 transition-all duration-300 group-hover:gap-2">
                    Open
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </Reveal>

              <Reveal delay={0.26}>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-navy/10 pt-5">
                  <p className="font-display text-sm italic text-navy/70">
                    “{motto?.heading ?? settings.motto}”
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.7rem] font-semibold text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-gold-600" /> Nursery
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-gold-600" /> Primary
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-gold-600" /> JSS 1–3
                    </span>
                  </div>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-6 xl:col-span-6">
              <Reveal delay={0.1} y={26} className="relative mx-auto w-full max-w-[480px]">
                <svg
                  className="absolute -right-6 -top-8 h-40 w-40 text-gold/70 motion-safe:animate-float-slow sm:-right-10 sm:h-52 sm:w-52"
                  viewBox="0 0 200 200"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 150C12 74 74 12 150 12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeDasharray="4 7"
                  />
                  <circle cx="150" cy="12" r="4" fill="currentColor" />
                </svg>

                <div className="group arch relative aspect-[4/5] overflow-hidden border-[7px] border-white bg-navy shadow-[0_40px_80px_-40px_rgba(7,26,74,0.6)]">
                  <Image
                    src={heroImage}
                    alt={hero?.imageAlt ?? "Treasure-Gold Academy pupils in school uniform"}
                    fill
                    sizes="(min-width: 1024px) 480px, 90vw"
                    className="object-cover motion-safe:animate-slow-zoom"
                    priority
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-navy/45 via-transparent to-navy/10 transition-opacity duration-500 group-hover:opacity-80"
                    aria-hidden="true"
                  />
                </div>

                <div className="absolute -bottom-6 -left-3 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-lift motion-safe:animate-float sm:-left-8 sm:px-5">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-cream p-0.5">
                    <Image src={settings.logoUrl} alt="" fill sizes="44px" className="object-contain" />
                  </span>
                  <div>
                    <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-gold-600">Classes we offer</p>
                    <p className="mt-0.5 text-xs font-bold text-navy sm:text-sm">Nursery · Primary · JSS 1–3</p>
                  </div>
                </div>

                <div className="absolute -right-2 top-1/3 hidden rotate-3 rounded-2xl bg-navy px-4 py-3 text-center text-white shadow-xl motion-safe:animate-float-slow sm:block">
                  <p className="font-display text-lg font-bold text-gold">Igoba</p>
                  <p className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-white/60">Akure North</p>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Promises */}
      {promises ? (
        <section className="relative z-10 bg-white">
          <div className="container-x -mt-10 pb-2 sm:-mt-12">
            <div className="grid grid-cols-2 gap-2.5 rounded-[1.75rem] border border-line bg-white p-2.5 shadow-lift sm:gap-4 sm:p-4 lg:grid-cols-4">
              {promises.items.map((item, index) => (
                <Reveal
                  key={item.id}
                  delay={index * 0.06}
                  className="group flex items-start gap-2.5 rounded-2xl border border-transparent p-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/20 hover:bg-cream-50 hover:shadow-soft sm:gap-3 sm:p-4"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-gold-600 transition-all duration-300 group-hover:rotate-3 group-hover:scale-105 group-hover:bg-gold group-hover:text-navy sm:h-10 sm:w-10">
                    <Icon name={item.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.8rem] font-bold leading-snug text-navy sm:text-sm">{item.label}</span>
                    {item.description ? (
                      <span className="mt-1 hidden text-xs leading-5 text-muted sm:block">{item.description}</span>
                    ) : null}
                  </span>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* -------------------------------------------------------------- Welcome */}
      {welcome ? (
        <section className="section bg-cream-100">
          <div className="container-x">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <Reveal className="relative">
                  <div className="group relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-lift">
                    <Image
                      src={welcomeImage}
                      alt={welcome.imageAlt ?? "Pupils gathered at Treasure-Gold Academy"}
                      fill
                      sizes="(min-width: 1024px) 480px, 90vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-navy/25 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-40"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="absolute -bottom-8 -right-3 hidden w-40 rounded-2xl border border-gold/30 bg-white p-4 text-center shadow-lift motion-safe:animate-float-slow sm:block md:w-44">
                    <span className="relative mx-auto block h-14 w-14 overflow-hidden rounded-full bg-cream">
                      <Image src={settings.logoUrl} alt="" fill sizes="56px" className="object-contain p-1" />
                    </span>
                    <p className="mt-2 font-display text-[0.8rem] font-bold leading-tight text-navy">
                      God Is Our Knowledge Instructor
                    </p>
                  </div>
                  <div className="absolute -left-3 -top-3 h-16 w-16 rounded-tl-[1.5rem] border-l-2 border-t-2 border-gold/60" aria-hidden="true" />
                </Reveal>
              </div>

              <div className="lg:col-span-7">
                <Reveal>
                  <SectionHeading
                    eyebrow={welcome.eyebrow ?? "Welcome to our school"}
                    title={welcome.heading ?? "A Place to Learn, Grow and Shine"}
                    description={welcome.subheading ?? undefined}
                  />
                  <div className="mt-4 space-y-3 text-[0.95rem] leading-7 text-ink/75 sm:mt-5 sm:space-y-4 sm:text-[0.98rem] sm:leading-8">
                    {(welcome.body ?? "")
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                  </div>

                  <ul className="mt-5 grid gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3">
                    {["Nursery / Pre-School", "Primary School, Grade 1–6", "Secondary School, JSS 1–3", "Values-led learning"].map(
                      (item) => (
                        <li key={item} className="flex items-center gap-2.5 text-[0.84rem] font-semibold text-navy sm:text-sm">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-600">
                            <Check className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      )
                    )}
                  </ul>

                  <div className="mt-7 flex flex-col gap-3 min-[440px]:flex-row min-[440px]:flex-wrap">
                    <Link href={welcome.buttonUrl ?? "/about"} className="btn-navy">
                      {welcome.buttonLabel ?? "Discover Our Story"} <ArrowRight className="h-4 w-4" />
                    </Link>
                    <a href={telHref(settings.phonePrimary)} className="btn-outline">
                      <Phone className="h-4 w-4" /> {settings.phonePrimary}
                    </a>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ----------------------------------------------------------- Programmes */}
      <section className="section bg-white">
        <div className="container-x">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <Reveal>
              <SectionHeading
                eyebrow={programmesSection?.eyebrow ?? "Academics"}
                title={programmesSection?.heading ?? "Our Academic Programmes"}
                description={
                  programmesSection?.subheading ??
                  "A clear pathway from a child's first classroom to confident junior secondary learning."
                }
              />
            </Reveal>
            <Reveal delay={0.1} className="sm:shrink-0">
              <Link href="/academics" className="btn-outline btn-sm w-full sm:w-auto">
                All programmes <ChevronRight className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-8 grid gap-5 sm:gap-6 md:grid-cols-3">
            {programmes.slice(0, 3).map((programme, index) => (
              <Reveal key={programme.id} delay={index * 0.08}>
                <ProgrammeCard programme={programme} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- Why parents */}
      {why ? (
        <section className="section relative overflow-hidden bg-navy text-white">
          <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-32 top-0 h-[28rem] w-[28rem] rounded-full bg-gold/10 blur-3xl"
            aria-hidden="true"
          />
          <div className="container-x relative">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <Reveal className="relative mx-auto max-w-lg">
                  <div className="group relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl">
                    <Image
                      src={whyImage}
                      alt={why.imageAlt ?? "Pupils learning in the school computer room"}
                      fill
                      sizes="(min-width: 1024px) 520px, 90vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute -bottom-10 -right-2 hidden w-48 overflow-hidden rounded-2xl border-4 border-navy shadow-2xl motion-safe:animate-float-slow sm:block md:w-56">
                    <div className="relative aspect-[4/3]">
                      <Image
                        src={whySecondary}
                        alt="Classroom activity at Treasure-Gold Academy"
                        fill
                        sizes="224px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                  <div className="absolute -left-4 -top-4 h-20 w-20 rounded-full border border-gold/40 motion-safe:animate-float-slow" aria-hidden="true" />
                  <div className="absolute -left-4 -top-4 flex h-20 w-20 items-center justify-center">
                    <Quote className="h-6 w-6 text-gold" aria-hidden="true" />
                  </div>
                </Reveal>
              </div>

              <div className="lg:col-span-6">
                <Reveal>
                  <SectionHeading
                    tone="dark"
                    eyebrow={why.eyebrow ?? "Why families choose us"}
                    title={why.heading ?? "Why Parents Choose Us"}
                    description={why.subheading ?? undefined}
                  />
                </Reveal>
                <div className="mt-6 grid gap-x-6 gap-y-4 sm:mt-7 sm:grid-cols-2 sm:gap-y-5">
                  {why.items.map((item, index) => (
                    <Reveal key={item.id} delay={0.05 + index * 0.04} className="group flex gap-3">
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold transition-all duration-300 group-hover:bg-gold group-hover:text-navy">
                        <Icon name={item.icon} className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-white">{item.label}</span>
                        {item.description ? (
                          <span className="mt-1 block text-xs leading-6 text-white/55">{item.description}</span>
                        ) : null}
                      </span>
                    </Reveal>
                  ))}
                </div>
                <Reveal delay={0.2}>
                  <div className="mt-7 flex flex-col gap-3 min-[440px]:flex-row min-[440px]:flex-wrap">
                    <Link href="/about" className="btn-primary btn-sm">
                      About our school <ArrowRight className="h-4 w-4" />
                    </Link>
                    <a
                      href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost-light btn-sm"
                    >
                      <MessageCircle className="h-4 w-4" /> Ask a question
                    </a>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ---------------------------------------------------------------- Motto */}
      <section className="section relative overflow-hidden bg-cream">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" aria-hidden="true" />
        <div className="container-x relative">
          <Reveal className="relative mx-auto max-w-4xl text-center">
            <div className="mx-auto mb-5 h-px w-16 bg-gold" />
            <span className="relative mx-auto mb-5 block h-20 w-20 overflow-hidden rounded-full bg-white p-2 shadow-soft transition-transform duration-500 hover:rotate-3 hover:scale-105">
              <Image src={settings.logoUrl} alt="" fill sizes="80px" className="object-contain" />
            </span>
            <p className="text-[0.66rem] font-bold uppercase tracking-[0.24em] text-gold-600 sm:text-[0.68rem] sm:tracking-[0.26em]">
              {motto?.eyebrow ?? "Our motto"}
            </p>
            <h2 className="mt-3 font-display text-[1.75rem] font-bold italic leading-tight text-navy sm:mt-4 sm:text-[2.6rem] lg:text-[3.1rem]">
              “{motto?.heading ?? "God Is Our Knowledge Instructor"}”
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-[0.95rem] leading-7 text-ink/70 sm:mt-6 sm:text-[0.98rem] sm:leading-8">
              {motto?.body ??
                "We emphasise knowledge, character, and responsible growth, nurturing children to become God-fearing, disciplined, and academically excellent individuals."}
            </p>
            <div className="mx-auto mt-6 h-px w-24 bg-gold/50 sm:mt-8" />
          </Reveal>
        </div>
      </section>

      {/* -------------------------------------------------------------- Gallery */}
      {previewImages.length ? (
        <section className="section bg-white">
          <div className="container-x">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
              <Reveal>
                <SectionHeading
                  eyebrow={gallerySection?.eyebrow ?? "Life at school"}
                  title={gallerySection?.heading ?? "A Glimpse of School Life"}
                  description={
                    gallerySection?.subheading ??
                    "Classrooms, the computer room, play, and the moments that make our community."
                  }
                />
              </Reveal>
              <Reveal delay={0.08} className="sm:shrink-0">
                <Link href="/life-at-school" className="btn-outline btn-sm w-full sm:w-auto">
                  View the gallery <ChevronRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
            <Reveal delay={0.1} className="mt-8">
              <GalleryGrid images={previewImages} showFilters={false} limit={4} />
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* --------------------------------------------------------------- Events */}
      {events.length ? (
        <section className="section bg-cream-100">
          <div className="container-x">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
              <Reveal>
                <SectionHeading
                  eyebrow="School calendar"
                  title="What's Coming Up"
                  description="Confirmed dates from the school diary — open days, meetings, exams and celebrations."
                />
              </Reveal>
              <Reveal delay={0.08} className="sm:shrink-0">
                <Link href="/events" className="btn-outline btn-sm w-full sm:w-auto">
                  All events <ChevronRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
            <div className="mt-8 grid gap-5 sm:gap-6 md:grid-cols-3">
              {events.map((event, index) => (
                <Reveal key={event.id} delay={index * 0.06}>
                  <EventCard event={event} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ----------------------------------------------------------------- News */}
      {news.length ? (
        <section className="section bg-cream-50">
          <div className="container-x">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
              <Reveal>
                <SectionHeading
                  eyebrow={newsSection?.eyebrow ?? "News & updates"}
                  title={newsSection?.heading ?? "Latest from the School"}
                  description={newsSection?.subheading ?? "Announcements, events and notices from Treasure-Gold Academy."}
                />
              </Reveal>
              <Reveal delay={0.08} className="sm:shrink-0">
                <Link href="/news" className="btn-outline btn-sm w-full sm:w-auto">
                  All updates <ChevronRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
            <div className="mt-8 grid gap-5 sm:gap-6 md:grid-cols-3">
              {news.map((post, index) => (
                <Reveal key={post.id} delay={index * 0.06}>
                  <NewsCard post={post} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <AdmissionCta
        settings={settings}
        heading={sections.cta?.heading ?? undefined}
        body={sections.cta?.subheading ?? undefined}
      />
    </>
  );
}
