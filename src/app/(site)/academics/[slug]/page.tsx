import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MessageCircle, Phone } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { AdmissionCta } from "@/components/sections/AdmissionCta";
import { Reveal } from "@/components/ui/Reveal";
import { ArticleBody } from "@/components/ui/ArticleBody";
import { Icon } from "@/components/ui/Icon";
import { getPageBySlug, getProgrammeBySlug, getProgrammes, getSettings } from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE, telHref, whatsappHref } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const programme = await getProgrammeBySlug(slug);
  if (!programme) return { title: "Programme not found" };
  return {
    title: programme.seoTitle ?? programme.name,
    description: programme.seoDescription ?? programme.shortDescription,
    alternates: { canonical: `/academics/${programme.slug}` },
    openGraph: {
      title: programme.name,
      description: programme.shortDescription,
      images: programme.imageUrl ? [{ url: programme.imageUrl }] : undefined,
    },
  };
}

export default async function ProgrammePage({ params }: Props) {
  const { slug } = await params;
  const [programme, settings, page, all] = await Promise.all([
    getProgrammeBySlug(slug),
    getSettings(),
    getPageBySlug("academics"),
    getProgrammes(),
  ]);

  if (!programme) notFound();

  const others = all.filter((item) => item.id !== programme.id).slice(0, 3);
  const approach = page?.sections.find((section) => section.sectionKey === "approach");

  return (
    <>
      <PageHero
        eyebrow="Academic programme"
        title={programme.name}
        subtitle={programme.shortDescription}
        image={programme.imageUrl}
        imageAlt={programme.imageAlt ?? programme.name}
        breadcrumb={programme.name}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-gold">
            {programme.gradeRange}
          </span>
          <Link href={`/admissions?programme=${encodeURIComponent(`${programme.name} (${programme.gradeRange})`)}#enquiry`} className="btn-primary btn-sm">
            Enquire about this programme <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageHero>

      <section className="section bg-white">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <Reveal>
                <Link href="/academics" className="link-arrow">
                  <ArrowLeft className="h-4 w-4" /> All programmes
                </Link>
                <h2 className="mt-5 font-display text-3xl font-bold text-navy sm:text-4xl">About this stage</h2>
                <div className="mt-5">
                  <ArticleBody
                    content={
                      programme.fullDescription ??
                      `${programme.shortDescription}\n\nSpeak with the school for the confirmed subject list, daily timetable and current admission arrangements for this stage.`
                    }
                  />
                </div>
              </Reveal>

              {approach?.items.length ? (
                <Reveal delay={0.08} className="mt-8">
                  <h2 className="font-display text-2xl font-bold text-navy">What learning looks like</h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {approach.items.slice(0, 6).map((item) => (
                      <div
                        key={item.id}
                        className="group flex items-start gap-3 rounded-2xl border border-line bg-cream-50 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:bg-white hover:shadow-soft"
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-gold-600 shadow-sm transition-all duration-300 group-hover:bg-gold group-hover:text-navy">
                          <Icon name={item.icon} className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-navy">{item.label}</p>
                          {item.description ? <p className="mt-1 text-xs leading-6 text-muted">{item.description}</p> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </Reveal>
              ) : null}
            </div>

            <aside className="lg:col-span-5">
              <Reveal delay={0.1} className="sticky top-28 space-y-5">
                <div className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-soft">
                  {programme.imageUrl ? (
                    <div className="relative aspect-[16/10]">
                      <Image
                        src={programme.imageUrl}
                        alt={programme.imageAlt ?? programme.name}
                        fill
                        sizes="(min-width: 1024px) 420px, 90vw"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="p-6">
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-600">Stage</p>
                    <p className="mt-1 font-display text-xl font-bold text-navy">{programme.gradeRange}</p>
                    <p className="mt-3 text-sm leading-7 text-muted">
                      Ask about subject lists, class sizes and current admission arrangements. The school team will give
                      you confirmed, up-to-date information.
                    </p>
                    <div className="mt-5 space-y-2">
                      <Link
                        href={`/admissions?programme=${encodeURIComponent(`${programme.name} (${programme.gradeRange})`)}#enquiry`}
                        className="btn-primary w-full"
                      >
                        Make an enquiry
                      </Link>
                      <a href={telHref(settings.phonePrimary)} className="btn-outline w-full">
                        <Phone className="h-4 w-4" /> {settings.phonePrimary}
                      </a>
                      <a
                        href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-outline w-full"
                      >
                        <MessageCircle className="h-4 w-4" /> WhatsApp the school
                      </a>
                    </div>
                  </div>
                </div>

                {others.length ? (
                  <div className="rounded-[1.75rem] border border-line bg-cream-50 p-6">
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-600">Other stages</p>
                    <ul className="mt-3 space-y-2">
                      {others.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={`/academics/${item.slug}`}
                            className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-navy shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-cream hover:text-gold-600 hover:shadow-soft"
                          >
                            <span>{item.name}</span>
                            <span className="text-[0.65rem] font-bold uppercase tracking-wider text-muted">
                              {item.gradeRange}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Reveal>
            </aside>
          </div>
        </div>
      </section>

      <AdmissionCta settings={settings} heading="Ready to Take the Next Step?" />
    </>
  );
}
