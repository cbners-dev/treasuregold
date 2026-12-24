import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { AdmissionCta } from "@/components/sections/AdmissionCta";
import { Reveal } from "@/components/ui/Reveal";
import { Icon } from "@/components/ui/Icon";
import { ArticleBody } from "@/components/ui/ArticleBody";
import { getGallery, getPageBySlug, getSettings, toSectionMap } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("about"), getSettings()]);
  return {
    title: page?.seoTitle ?? "About Our School",
    description:
      page?.seoDescription ??
      `Learn about ${settings.schoolName} in Igoba, Akure North, Ondo State — our values, approach to learning and caring community.`,
    alternates: { canonical: "/about" },
  };
}

export default async function AboutPage() {
  const [page, settings, gallery] = await Promise.all([getPageBySlug("about"), getSettings(), getGallery()]);
  const s = toSectionMap(page?.sections);

  return (
    <>
      <PageHero
        eyebrow={s.hero?.eyebrow ?? "About us"}
        title={s.hero?.heading ?? "A Caring Community, A Strong Foundation"}
        subtitle={
          s.hero?.subheading ??
          "Treasure-Gold Academy is a values-led school in Igoba, Akure North, Ondo State, where children are known, guided and encouraged to shine."
        }
        image={s.hero?.imageUrl ?? "/images/students-group.jpg"}
        imageAlt={s.hero?.imageAlt ?? "Treasure-Gold Academy pupils"}
        breadcrumb="About Us"
      />

      <section className="section bg-white">
        <div className="container-x">
          <div className="grid items-start gap-9 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <Reveal className="relative">
                <div className="group relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-lift">
                  <Image
                    src={s.overview?.imageUrl ?? "/images/classroom-activity.jpg"}
                    alt={s.overview?.imageAlt ?? "Pupils in class at Treasure-Gold Academy"}
                    fill
                    sizes="(min-width: 1024px) 460px, 90vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-navy/25 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-40"
                    aria-hidden="true"
                  />
                </div>
                <div className="absolute -bottom-5 -right-3 hidden w-48 rounded-2xl border border-gold/30 bg-white p-4 shadow-lift motion-safe:animate-float-slow sm:block">
                  <span className="relative mx-auto block h-12 w-12 overflow-hidden rounded-full bg-cream">
                    <Image src={settings.logoUrl} alt="" fill sizes="48px" className="object-contain p-1" />
                  </span>
                  <p className="mt-2 text-center font-display text-[0.8rem] font-bold leading-tight text-navy">
                    {settings.motto}
                  </p>
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-7">
              <Reveal>
                <SectionHeading
                  eyebrow={s.overview?.eyebrow ?? "Our school"}
                  title={s.overview?.heading ?? "A Place to Learn, Grow and Shine"}
                  description={s.overview?.subheading ?? undefined}
                />
                <div className="mt-6">
                  <ArticleBody
                    content={
                      s.overview?.body ??
                      `Treasure-Gold Academy is a caring learning community committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow. We provide quality education across Nursery/Pre-School, Primary School (Grade 1–5), and Secondary School (JSS 1–3).

Located in Igoba, Akure North, Ondo State, our school provides a safe, secure and conducive learning environment where children can grow academically, morally and spiritually.`
                    }
                  />
                </div>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/admissions" className="btn-primary">
                    Start an admission enquiry <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/life-at-school" className="btn-outline">
                    See life at school
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-cream-100">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Our direction"
              title="Vision and Mission"
              description="Our statements of purpose guide teaching, relationships and the everyday life of the school."
            />
          </Reveal>
          <div className="mx-auto mt-8 grid max-w-5xl gap-5 sm:gap-6 md:grid-cols-2">
            {[
              {
                key: "vision",
                label: "Our Vision",
                fallback:
                  "To be a leading institution that nurtures God-fearing, disciplined and academically excellent individuals who contribute positively to society.",
              },
              {
                key: "mission",
                label: "Our Mission",
                fallback:
                  "To provide quality, value-based education in a safe and conducive environment that develops the intellectual, moral, spiritual and physical potential of every child.",
              },
            ].map((block, index) => {
              const section = s[block.key];
              return (
                <Reveal key={block.key} delay={index * 0.08}>
                  <article className="group relative h-full overflow-hidden rounded-[1.75rem] border border-line bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift sm:p-8">
                    <span
                      className="absolute right-5 top-5 font-display text-5xl text-gold/15 transition-colors duration-300 group-hover:text-gold/30"
                      aria-hidden="true"
                    >
                      0{index + 1}
                    </span>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cream text-gold-600 transition-all duration-300 group-hover:rotate-3 group-hover:scale-105 group-hover:bg-gold group-hover:text-navy">
                      {index === 0 ? <Icon name="compass" className="h-5 w-5" /> : <Icon name="target" className="h-5 w-5" />}
                    </span>
                    <h3 className="mt-4 font-display text-xl font-bold text-navy">{section?.heading ?? block.label}</h3>
                    <p className="mt-3 text-sm leading-7 text-muted">
                      {section?.body ?? block.fallback}
                    </p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              eyebrow={s.values?.eyebrow ?? "What we stand for"}
              title={s.values?.heading ?? "Our Core Values"}
              description={
                s.values?.subheading ??
                "The convictions that shape our classrooms, our relationships and our expectations of one another."
              }
            />
          </Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(s.values?.items ?? []).map((value, index) => (
              <Reveal key={value.id} delay={Math.min(index * 0.04, 0.3)}>
                <div className="group flex h-full items-start gap-3 rounded-2xl border border-line bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:bg-cream-50 hover:shadow-soft">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream text-gold-600 transition-all duration-300 group-hover:bg-gold group-hover:text-navy">
                    <Icon name={value.icon} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-navy">{value.label}</p>
                    {value.description ? <p className="mt-1 text-xs leading-6 text-muted">{value.description}</p> : null}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-navy text-white">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <SectionHeading
                tone="dark"
                eyebrow={s.approach?.eyebrow ?? "Our approach"}
                title={s.approach?.heading ?? "Learning with Purpose and Care"}
                description={s.approach?.subheading ?? undefined}
              />
            </div>
            <div className="lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                {(s.approach?.items ?? []).map((item, index) => (
                  <Reveal
                    key={item.id}
                    delay={index * 0.05}
                    className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:bg-white/10"
                  >
                    <p className="flex items-center gap-2 text-sm font-bold text-white">
                      <Check className="h-4 w-4 text-gold transition-transform duration-300 group-hover:scale-125" /> {item.label}
                    </p>
                    {item.description ? <p className="mt-2 text-xs leading-6 text-white/55">{item.description}</p> : null}
                  </Reveal>
                ))}
              </div>
            </div>
          </div>

          {gallery.length ? (
            <div className="mt-10 grid grid-cols-3 gap-3 sm:gap-4">
              {gallery.slice(0, 3).map((image) => (
                <div key={image.id} className="group relative aspect-[4/3] overflow-hidden rounded-2xl">
                  <Image
                    src={image.imageUrl}
                    alt={image.altText}
                    fill
                    sizes="(min-width: 1024px) 33vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <AdmissionCta
        settings={settings}
        heading="Come and See Our School"
        body="Arrange a visit, meet the team and see how your child would settle into life at Treasure-Gold Academy."
      />
    </>
  );
}
