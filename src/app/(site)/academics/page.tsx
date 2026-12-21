import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { AdmissionCta } from "@/components/sections/AdmissionCta";
import { Reveal } from "@/components/ui/Reveal";
import { Icon } from "@/components/ui/Icon";
import { ProgrammeCard } from "@/components/cards/ProgrammeCard";
import { getPageBySlug, getProgrammes, getSettings, toSectionMap } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("academics"), getSettings()]);
  return {
    title: page?.seoTitle ?? "Academics",
    description:
      page?.seoDescription ??
      `Nursery, Primary and Junior Secondary programmes at ${settings.schoolName}, Igoba, Akure North, Ondo State.`,
    alternates: { canonical: "/academics" },
  };
}

export default async function AcademicsPage() {
  const [page, programmes, settings] = await Promise.all([getPageBySlug("academics"), getProgrammes(), getSettings()]);
  const s = toSectionMap(page?.sections);

  return (
    <>
      <PageHero
        eyebrow={s.hero?.eyebrow ?? "Academics"}
        title={s.hero?.heading ?? "Learning That Builds Confidence"}
        subtitle={
          s.hero?.subheading ??
          "A thoughtful pathway through Nursery, Primary and Junior Secondary, with strong foundations and caring teaching at every stage."
        }
        image={s.hero?.imageUrl ?? "/images/classroom-activity.jpg"}
        imageAlt={s.hero?.imageAlt ?? "Classroom activity at Treasure-Gold Academy"}
        breadcrumb="Academics"
      >
        <Link href="/admissions#enquiry" className="btn-primary">
          Enquire about a class <ArrowRight className="h-4 w-4" />
        </Link>
      </PageHero>

      <section className="section bg-white">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <Reveal>
                <SectionHeading
                  eyebrow={s.intro?.eyebrow ?? "Our programmes"}
                  title={s.intro?.heading ?? "Every Stage, Carefully Planned"}
                  description={s.intro?.subheading ?? undefined}
                />
              </Reveal>
            </div>
            <div className="lg:col-span-7">
              <Reveal delay={0.08} className="max-w-prose">
                <p className="text-[0.95rem] leading-7 text-ink/75 sm:text-[1.02rem] sm:leading-8">
                  {s.intro?.body ??
                    "Our classes are organised into three stages so that teaching, expectations and care are matched to each child's development. Children are known individually, encouraged to ask questions, and supported to grow in confidence alongside their academic work."}
                </p>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    "Qualified and caring teachers",
                    "Conducive learning environment",
                    "Discipline and character building",
                    "Creative and enjoyable learning",
                  ].map((item) => (
                    <p key={item} className="flex items-center gap-2.5 text-sm font-semibold text-navy">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-gold/15 text-gold-600">
                        <Check className="h-3 w-3" />
                      </span>
                      {item}
                    </p>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>

          <div className="mt-8 space-y-5 sm:mt-10 sm:space-y-6">
            {programmes.map((programme, index) => (
              <Reveal key={programme.id} delay={0.04}>
                <article className="group grid overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift md:grid-cols-12">
                  <div className={`relative min-h-64 md:col-span-5 ${index % 2 === 1 ? "md:order-2" : ""}`}>
                    {programme.imageUrl ? (
                      <Image
                        src={programme.imageUrl}
                        alt={programme.imageAlt ?? programme.name}
                        fill
                        sizes="(min-width: 768px) 40vw, 100vw"
                        className="object-cover transition duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full min-h-64 items-center justify-center bg-gradient-to-br from-navy to-navy-700">
                        <Icon name="graduation" className="h-12 w-12 text-gold/60" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/50 to-transparent md:bg-gradient-to-r md:from-transparent md:to-white/5" />
                    <span className="absolute bottom-3 left-3 rounded-full bg-gold px-3 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-navy">
                      {programme.gradeRange}
                    </span>
                  </div>
                  <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Programme</p>
                    <h2 className="mt-2 font-display text-2xl font-bold text-navy sm:text-3xl">{programme.name}</h2>
                    <p className="mt-3 text-sm leading-7 text-muted">{programme.shortDescription}</p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link href={`/academics/${programme.slug}`} className="btn-navy btn-sm">
                        Programme details <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/admissions?programme=${encodeURIComponent(`${programme.name} (${programme.gradeRange})`)}#enquiry`}
                        className="link-arrow"
                      >
                        Enquire about this stage
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-cream-100">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow={s.approach?.eyebrow ?? "How we teach"}
              title={s.approach?.heading ?? "Support for the Whole Child"}
              description={
                s.approach?.subheading ??
                "Academic work is only one part of school life. We also nurture character, creativity and confidence."
              }
            />
          </Reveal>
          <div className="mx-auto mt-8 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(s.approach?.items ?? []).map((item, index) => (
              <Reveal key={item.id} delay={Math.min(index * 0.05, 0.25)}>
                <div className="group h-full rounded-2xl border border-line bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-gold-600 transition-all duration-300 group-hover:rotate-3 group-hover:scale-105 group-hover:bg-gold group-hover:text-navy">
                    <Icon name={item.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold text-navy">{item.label}</h3>
                  {item.description ? <p className="mt-1.5 text-xs leading-6 text-muted">{item.description}</p> : null}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {programmes.length ? (
        <section className="section-tight bg-white">
          <div className="container-x">
            <Reveal>
              <SectionHeading align="center" eyebrow="At a glance" title="Choose a Stage to Explore" />
            </Reveal>
            <div className="mt-7 grid gap-5 sm:gap-6 md:grid-cols-3">
              {programmes.map((programme) => (
                <ProgrammeCard key={programme.id} programme={programme} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <AdmissionCta
        settings={settings}
        heading="Questions About a Class?"
        body="Tell us your child's age and the stage you are considering. Our team will explain the options and the next steps."
      />
    </>
  );
}
