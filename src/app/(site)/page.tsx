import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, MessageCircle, Phone, Quote } from "lucide-react";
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
        <div className="container-x relative pb-24 pt-10 sm:pb-28 sm:pt-14 lg:pb-32 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-6 xl:col-span-6">
              <Reveal>
                <p className="inline-flex items-center gap-3 rounded-full border border-gold/40 bg-white/70 px-4 py-1.5 text-[0.64rem] font-bold uppercase tracking-[0.2em] text-gold-600 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                  {hero?.eyebrow ?? "Welcome to Treasure-Gold Academy"}
                </p>
              </Reveal>

              <Reveal delay={0.06}>
                <h1 className="mt-5 font-display text-[2.6rem] font-bold leading-[1.04] tracking-[-0.01em] text-navy sm:text-[3.4rem] lg:text-[3.6rem] xl:text-[4rem]">
                  {firstLine}
                  {secondLine ? (
                    <>
                      {" "}
                      <span className="relative inline-block italic text-gold-600">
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
                <p className="mt-6 max-w-xl text-[1.02rem] leading-8 text-ink/75 sm:text-lg">
                  {hero?.subheading ??
                    "A caring learning community committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow."}
                </p>
              </Reveal>

              <Reveal delay={0.18}>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link href={hero?.buttonUrl ?? "/admissions"} className="btn-primary">
                    {hero?.buttonLabel ?? "Enquire About Admission"} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href={hero?.secondaryUrl ?? "/about"} className="btn-outline">
                    {hero?.secondaryLabel ?? "Explore Our School"}
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={0.24}>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-navy/10 pt-5">
                  <p className="font-display text-sm italic text-navy/70">
                    “{motto?.heading ?? settings.motto}”
                  </p>
                  <div className="flex items-center gap-4 text-[0.7rem] font-semibold text-muted">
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
                  className="absolute -right-6 -top-8 h-40 w-40 text-gold/70 sm:-right-10 sm:h-52 sm:w-52"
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

                <div className="arch relative aspect-[4/5] overflow-hidden border-[7px] border-white bg-navy shadow-[0_40px_80px_-40px_rgba(7,26,74,0.6)]">
                  <Image
                    src={heroImage}
                    alt={hero?.imageAlt ?? "Treasure-Gold Academy pupils in school uniform"}
                    fill
                    sizes="(min-width: 1024px) 480px, 90vw"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy/45 via-transparent to-navy/10" aria-hidden="true" />
                </div>

                <div className="absolute -bottom-6 -left-3 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-lift sm:-left-8 sm:px-5">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-cream p-0.5">
                    <Image src={settings.logoUrl} alt="" fill sizes="44px" className="object-contain" />
                  </span>
                  <div>
                    <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-gold-600">Classes we offer</p>
                    <p className="mt-0.5 text-xs font-bold text-navy sm:text-sm">Nursery · Primary · JSS 1–3</p>
                  </div>
                </div>

                <div className="absolute -right-2 top-1/3 hidden rotate-3 rounded-2xl bg-navy px-4 py-3 text-center text-white shadow-xl sm:block">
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
          <div className="container-x -mt-12 pb-4 sm:-mt-14">
            <div className="grid grid-cols-2 gap-3 rounded-[1.75rem] border border-line bg-white p-3 shadow-lift sm:gap-4 sm:p-4 lg:grid-cols-4">
              {promises.items.map((item, index) => (
                <Reveal
                  key={item.id}
                  delay={index * 0.06}
                  className="group flex items-start gap-3 rounded-2xl p-3 transition hover:bg-cream-50 sm:p-4"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-gold-600 transition group-hover:bg-gold group-hover:text-navy">
                    <Icon name={item.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold leading-snug text-navy">{item.label}</span>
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
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <Reveal className="relative">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-lift">
                    <Image
                      src={welcomeImage}
                      alt={welcome.imageAlt ?? "Pupils gathered at Treasure-Gold Academy"}
                      fill
                      sizes="(min-width: 1024px) 480px, 90vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="absolute -bottom-8 -right-3 hidden w-40 rounded-2xl border border-gold/30 bg-white p-4 text-center shadow-lift sm:block md:w-44">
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
                  <div className="mt-5 space-y-4 text-[0.98rem] leading-8 text-ink/75">
                    {(welcome.body ?? "")
                      .split(/\n\s*\n/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                      ))}
                  </div>

                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {["Nursery / Pre-School", "Primary School, Grade 1–6", "Secondary School, JSS 1–3", "Values-led learning"].map(
                      (item) => (
                        <li key={item} className="flex items-center gap-2.5 text-sm font-semibold text-navy">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gold/15 text-gold-600">
                            <Check className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      )
                    )}
                  </ul>

                  <div className="mt-8 flex flex-wrap gap-3">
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
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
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
            <Reveal delay={0.1}>
              <Link href="/academics" className="btn-outline btn-sm shrink-0">
                All programmes <ChevronRight className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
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
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-6">
                <Reveal className="relative mx-auto max-w-lg">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl">
                    <Image
                      src={whyImage}
                      alt={why.imageAlt ?? "Pupils learning in the school computer room"}
                      fill
                      sizes="(min-width: 1024px) 520px, 90vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="absolute -bottom-10 -right-2 hidden w-48 overflow-hidden rounded-2xl border-4 border-navy shadow-2xl sm:block md:w-56">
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
                  <div className="absolute -left-4 -top-4 h-20 w-20 rounded-full border border-gold/40" aria-hidden="true" />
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
                <div className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  {why.items.map((item, index) => (
                    <Reveal key={item.id} delay={0.05 + index * 0.04} className="flex gap-3">
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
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
                  <div className="mt-8 flex flex-wrap gap-3">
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
      <section className="section bg-cream">
        <div className="container-x">
          <Reveal className="relative mx-auto max-w-4xl text-center">
            <div className="mx-auto mb-6 h-px w-16 bg-gold" />
            <span className="relative mx-auto mb-6 block h-20 w-20 overflow-hidden rounded-full bg-white p-2 shadow-soft">
              <Image src={settings.logoUrl} alt="" fill sizes="80px" className="object-contain" />
            </span>
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.26em] text-gold-600">{motto?.eyebrow ?? "Our motto"}</p>
            <h2 className="mt-4 font-display text-[2rem] font-bold italic leading-tight text-navy sm:text-[2.9rem] lg:text-[3.4rem]">
              “{motto?.heading ?? "God Is Our Knowledge Instructor"}”
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-[0.98rem] leading-8 text-ink/70">
              {motto?.body ??
                "We emphasise knowledge, character, and responsible growth, nurturing children to become God-fearing, disciplined, and academically excellent individuals."}
            </p>
            <div className="mx-auto mt-8 h-px w-24 bg-gold/50" />
          </Reveal>
        </div>
      </section>

      {/* -------------------------------------------------------------- Gallery */}
      {previewImages.length ? (
        <section className="section bg-white">
          <div className="container-x">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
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
              <Reveal delay={0.08}>
                <Link href="/life-at-school" className="btn-outline btn-sm shrink-0">
                  View the gallery <ChevronRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
            <Reveal delay={0.1} className="mt-9">
              <GalleryGrid images={previewImages} showFilters={false} limit={4} />
            </Reveal>
          </div>
        </section>
      ) : null}

      {/* --------------------------------------------------------------- Events */}
      {events.length ? (
        <section className="section bg-cream-100">
          <div className="container-x">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <Reveal>
                <SectionHeading
                  eyebrow="School calendar"
                  title="What's Coming Up"
                  description="Confirmed dates from the school diary — open days, meetings, exams and celebrations."
                />
              </Reveal>
              <Reveal delay={0.08}>
                <Link href="/events" className="btn-outline btn-sm shrink-0">
                  All events <ChevronRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
            <div className="mt-9 grid gap-6 md:grid-cols-3">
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
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <Reveal>
                <SectionHeading
                  eyebrow={newsSection?.eyebrow ?? "News & updates"}
                  title={newsSection?.heading ?? "Latest from the School"}
                  description={newsSection?.subheading ?? "Announcements, events and notices from Treasure-Gold Academy."}
                />
              </Reveal>
              <Reveal delay={0.08}>
                <Link href="/news" className="btn-outline btn-sm shrink-0">
                  All updates <ChevronRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
            <div className="mt-9 grid gap-6 md:grid-cols-3">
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
