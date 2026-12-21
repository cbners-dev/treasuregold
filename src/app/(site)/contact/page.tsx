import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { ContactForm } from "@/components/forms/ContactForm";
import { getPageBySlug, getSettings, toSectionMap } from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE, formatPhone, telHref, whatsappHref } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("contact"), getSettings()]);
  return {
    title: page?.seoTitle ?? "Contact Us",
    description:
      page?.seoDescription ??
      `Contact ${settings.schoolName}, ${settings.address}. Call ${settings.phonePrimary} or send a message.`,
    alternates: { canonical: "/contact" },
  };
}

export default async function ContactPage() {
  const [page, settings] = await Promise.all([getPageBySlug("contact"), getSettings()]);
  const s = toSectionMap(page?.sections);
  const mapUrl = settings.mapEmbedUrl && settings.mapEmbedUrl.startsWith("https://") ? settings.mapEmbedUrl : null;

  return (
    <>
      <PageHero
        eyebrow={s.hero?.eyebrow ?? "Contact us"}
        title={s.hero?.heading ?? "We Would Love to Hear From You"}
        subtitle={
          s.hero?.subheading ??
          "Call, message or visit the school. Our team is happy to answer questions about admissions, school life or anything else."
        }
        breadcrumb="Contact"
      />

      <section className="section bg-white">
        <div className="container-x">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: MapPin,
                label: "Visit the school",
                value: settings.address,
                action: { label: "Get directions", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}` },
                external: true,
              },
              {
                icon: Phone,
                label: "Call us",
                value: `${formatPhone(settings.phonePrimary)}${settings.phoneSecondary ? ` · ${formatPhone(settings.phoneSecondary)}` : ""}`,
                action: { label: "Call now", href: telHref(settings.phonePrimary) },
              },
              {
                icon: MessageCircle,
                label: "WhatsApp",
                value: "Send a message and we will reply",
                action: { label: "Open WhatsApp", href: whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE) },
                external: true,
              },
              {
                icon: Clock,
                label: "School hours",
                value: settings.openingHours ?? "Contact the school to confirm current office hours",
                action: settings.officialEmail
                  ? { label: settings.officialEmail, href: `mailto:${settings.officialEmail}` }
                  : null,
              },
            ].map((item, index) => (
              <Reveal key={item.label} delay={index * 0.05}>
                <div className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-gold-600 transition-all duration-300 group-hover:rotate-3 group-hover:scale-105 group-hover:bg-gold group-hover:text-navy">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <p className="mt-4 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-muted">{item.label}</p>
                  <p className="mt-1 flex-1 text-sm font-semibold leading-6 text-navy">{item.value}</p>
                  {item.action ? (
                    <a
                      href={item.action.href}
                      {...("external" in item && item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-gold-600 transition-all duration-300 hover:gap-2.5 hover:text-navy"
                    >
                      {item.action.label} <Navigation className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-9 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <Reveal>
                <SectionHeading
                  eyebrow={s.intro?.eyebrow ?? "Get in touch"}
                  title={s.intro?.heading ?? "Send Us a Message"}
                  description={
                    s.intro?.subheading ??
                    "Complete the form and the school team will respond. For admission enquiries, please use the admissions form so we can help you faster."
                  }
                />
                <div className="mt-6">
                  <ContactForm />
                </div>
              </Reveal>
            </div>

            <aside className="lg:col-span-5">
              <Reveal delay={0.08} className="space-y-5">
                <div className="rounded-[1.75rem] bg-navy p-6 text-white sm:p-7">
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">Admissions</p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-white">Enquiring about a place?</h2>
                  <p className="mt-3 text-sm leading-7 text-white/60">
                    The admissions form asks the questions our team needs so they can respond with accurate information
                    about your child&apos;s stage.
                  </p>
                  <Link href="/admissions#enquiry" className="btn-primary btn-sm mt-5 w-full">
                    Go to admissions
                  </Link>
                </div>

                {mapUrl ? (
                  <div className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-soft">
                    <iframe
                      src={mapUrl}
                      title={`Map showing ${settings.schoolName}`}
                      className="h-64 w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="rounded-[1.75rem] border border-line bg-cream-50 p-6">
                    <p className="flex items-center gap-2 text-sm font-bold text-navy">
                      <MapPin className="h-4 w-4 text-gold-600" /> Finding us
                    </p>
                    <p className="mt-2 text-xs leading-6 text-muted">
                      {settings.address}. Please call the school before visiting so the team can receive you.
                    </p>
                    {settings.officialEmail ? (
                      <a href={`mailto:${settings.officialEmail}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-gold-600">
                        <Mail className="h-3.5 w-3.5" /> {settings.officialEmail}
                      </a>
                    ) : null}
                  </div>
                )}

                <div className="rounded-[1.75rem] border border-line bg-white p-6">
                  <p className="text-sm font-bold text-navy">A note on privacy</p>
                  <p className="mt-2 text-xs leading-6 text-muted">
                    We only ask for the information needed to reply. Messages are stored securely and are not published.
                    Read our{" "}
                    <Link href="/privacy" className="font-semibold text-navy underline decoration-gold/60 underline-offset-4">
                      privacy policy
                    </Link>
                    .
                  </p>
                </div>
              </Reveal>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
