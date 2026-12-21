import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Icon } from "@/components/ui/Icon";
import { AdmissionForm } from "@/components/forms/AdmissionForm";
import { getPageBySlug, getProgrammeOptions, getProgrammes, getSettings, toSectionMap } from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE, formatPhone, telHref, whatsappHref } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("admissions"), getSettings()]);
  return {
    title: page?.seoTitle ?? "Admissions",
    description:
      page?.seoDescription ??
      `Enquire about admission to ${settings.schoolName} — Nursery, Primary Grade 1–6 and Junior Secondary JSS 1–3 in Igoba, Akure North, Ondo State.`,
    alternates: { canonical: "/admissions" },
  };
}

type Props = { searchParams: Promise<{ programme?: string }> };

export default async function AdmissionsPage({ searchParams }: Props) {
  const [{ programme }, page, settings, programmes, options] = await Promise.all([
    searchParams,
    getPageBySlug("admissions"),
    getSettings(),
    getProgrammes(),
    getProgrammeOptions(),
  ]);
  const s = toSectionMap(page?.sections);
  const defaultProgramme = typeof programme === "string" ? programme : undefined;

  return (
    <>
      <PageHero
        eyebrow={s.hero?.eyebrow ?? "Admissions"}
        title={s.hero?.heading ?? "Begin Your Child's Journey With Us"}
        subtitle={
          s.hero?.subheading ??
          "We are glad you are considering Treasure-Gold Academy. Tell us a little about your child and our team will guide you through the next steps."
        }
        image={s.hero?.imageUrl ?? "/images/students-group.jpg"}
        imageAlt={s.hero?.imageAlt ?? "Pupils at Treasure-Gold Academy"}
        breadcrumb="Admissions"
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/apply" className="btn-primary">
            Apply online <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="#enquiry" className="btn-ghost-light">
            Make an enquiry
          </Link>
        </div>
      </PageHero>

      {/* How to enquire */}
      <section className="section bg-white">
        <div className="container-x">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <Reveal>
              <SectionHeading
                eyebrow={s.how?.eyebrow ?? "How it works"}
                title={s.how?.heading ?? "A Simple Enquiry Process"}
                description={s.how?.subheading ?? "Four clear steps from your first question to your child's first day."}
              />
            </Reveal>
            <Reveal delay={0.08}>
              <a href="#enquiry" className="btn-outline btn-sm">
                Go to the form <ChevronDown className="h-4 w-4" />
              </a>
            </Reveal>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {(s.how?.items ?? []).map((item, index) => (
              <Reveal key={item.id} delay={index * 0.06}>
                <li className="group relative h-full rounded-2xl border border-line bg-cream-50 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:bg-white hover:shadow-lift">
                  <span
                    className="absolute right-4 top-4 font-display text-4xl font-bold text-gold/20 transition-colors duration-300 group-hover:text-gold/40"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-gold transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">
                    <Icon name={item.icon} className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy">{item.label}</h3>
                  {item.description ? <p className="mt-2 text-xs leading-6 text-muted">{item.description}</p> : null}
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Stages */}
      <section className="section bg-cream-100">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow={s.stages?.eyebrow ?? "Classes available"}
              title={s.stages?.heading ?? "Stages at Treasure-Gold Academy"}
              description={
                s.stages?.subheading ?? "We welcome enquiries for each stage of the school. Contact us to confirm availability."
              }
            />
          </Reveal>
          <div className="mx-auto mt-8 grid max-w-5xl gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3">
            {programmes.map((item, index) => (
              <Reveal key={item.id} delay={index * 0.06}>
                <article className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cream text-gold-600 transition-all duration-300 group-hover:rotate-3 group-hover:scale-105 group-hover:bg-gold group-hover:text-navy">
                    <Icon name={index === 0 ? "smile" : index === 1 ? "book" : "graduation"} className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy">{item.name}</h3>
                  <p className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-gold-600">
                    {item.gradeRange}
                  </p>
                  <p className="mt-3 flex-1 text-xs leading-6 text-muted">{item.shortDescription}</p>
                  <Link
                    href={`/academics/${item.slug}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-gold-600"
                  >
                    Learn about this stage <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Enquiry form + contact */}
      <section id="enquiry" className="section scroll-mt-28 bg-white">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <Reveal>
                <AdmissionForm
                  programmeOptions={options}
                  phonePrimary={settings.phonePrimary}
                  whatsappNumber={settings.whatsappNumber}
                  whatsappMessage={DEFAULT_WHATSAPP_MESSAGE}
                  defaultProgramme={defaultProgramme}
                />
              </Reveal>
            </div>

            <aside className="lg:col-span-5">
              <Reveal delay={0.08} className="space-y-5">
                <div className="rounded-[1.75rem] bg-navy p-6 text-white sm:p-7">
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">Talk to us directly</p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-white">Prefer a conversation?</h2>
                  <p className="mt-3 text-sm leading-7 text-white/60">
                    Call or message the school during the working day and a member of the team will be glad to help.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    <a href={telHref(settings.phonePrimary)} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm transition hover:bg-white/10">
                      <Phone className="h-4 w-4 shrink-0 text-gold" />
                      {formatPhone(settings.phonePrimary)}
                    </a>
                    {settings.phoneSecondary ? (
                      <a href={telHref(settings.phoneSecondary)} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3 text-sm transition hover:bg-white/10">
                        <Phone className="h-4 w-4 shrink-0 text-gold" />
                        {formatPhone(settings.phoneSecondary)}
                      </a>
                    ) : null}
                    <a
                      href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-xl bg-[#1f8f4e] px-4 py-3 text-sm font-semibold transition hover:bg-[#187a41]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      Chat on WhatsApp
                    </a>
                  </div>
                  <p className="mt-5 flex items-start gap-2 text-xs leading-6 text-white/45">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                    {settings.address}
                  </p>
                  {settings.officialEmail ? (
                    <p className="mt-2 flex items-start gap-2 text-xs leading-6 text-white/45">
                      <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                      {settings.officialEmail}
                    </p>
                  ) : null}
                </div>

                <div className="rounded-[1.75rem] border border-line bg-cream-50 p-6">
                  <p className="flex items-center gap-2 text-sm font-bold text-navy">
                    <ShieldCheck className="h-4 w-4 text-gold-600" /> Your information is safe
                  </p>
                  <p className="mt-2 text-xs leading-6 text-muted">
                    Enquiries are stored securely and are only visible to authorised school staff. We do not publish
                    parent or child information. Read our{" "}
                    <Link href="/privacy" className="font-semibold text-navy underline decoration-gold/60 underline-offset-4">
                      privacy policy
                    </Link>
                    .
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {["No application fee to enquire", "No account needed", "Reply by call, WhatsApp or email"].map((item) => (
                      <span key={item} className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[0.65rem] font-semibold text-navy">
                        <Check className="h-3 w-3 text-gold-600" /> {item}
                      </span>
                    ))}
                  </div>
                </div>

                {settings.openingHours ? (
                  <div className="rounded-[1.75rem] border border-line bg-white p-6">
                    <p className="flex items-center gap-2 text-sm font-bold text-navy">
                      <Clock className="h-4 w-4 text-gold-600" /> Opening hours
                    </p>
                    <p className="mt-2 whitespace-pre-line text-xs leading-6 text-muted">{settings.openingHours}</p>
                  </div>
                ) : null}
              </Reveal>
            </aside>
          </div>
        </div>
      </section>

      {/* Online application */}
      <section id="apply" className="section-tight scroll-mt-28 bg-cream-100">
        <div className="container-x">
          <Reveal className="relative overflow-hidden rounded-[2rem] bg-navy px-6 py-8 text-white sm:px-10 sm:py-10">
            <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2.5 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-gold">
                  <span className="h-px w-8 bg-gold" /> Ready to apply?
                </p>
                <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                  Complete the full online application
                </h2>
                <p className="mt-2 text-sm leading-7 text-white/65">
                  If you already know the class you want, apply online in one sitting. You can upload the birth
                  certificate and last report card, and you will receive a reference number to keep.
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row lg:flex-col">
                <Link href="/apply" className="btn-primary shrink-0">
                  Apply online <ArrowRight className="h-4 w-4" />
                </Link>
                <a href={telHref(settings.phonePrimary)} className="btn-ghost-light shrink-0">
                  <Phone className="h-4 w-4" /> Ask first
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQs */}
      {s.faq?.items.length ? (
        <section className="section bg-cream">
          <div className="container-x">
            <div className="mx-auto max-w-3xl">
              <Reveal>
                <SectionHeading
                  align="center"
                  eyebrow={s.faq.eyebrow ?? "Questions"}
                  title={s.faq.heading ?? "Frequently Asked Questions"}
                  description={s.faq.subheading ?? undefined}
                />
              </Reveal>
              <div className="mt-8 space-y-3">
                {s.faq.items.map((item, index) => (
                  <Reveal key={item.id} delay={Math.min(index * 0.04, 0.2)}>
                    <details className="group rounded-2xl border border-line bg-white p-5 transition-all duration-300 hover:border-gold/40 hover:shadow-soft open:border-gold/40 open:shadow-soft">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-sm font-bold text-navy marker:hidden">
                        {item.label}
                        <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-gold-600 transition group-open:rotate-180" />
                      </summary>
                      {item.description ? <p className="mt-3 text-sm leading-7 text-muted">{item.description}</p> : null}
                    </details>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
