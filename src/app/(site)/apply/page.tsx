import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { ApplicationForm } from "@/components/forms/ApplicationForm";
import { getProgrammeOptions, getSettings } from "@/lib/content";
import { APPLICATION_MAX_FILE_BYTES, APPLICATION_MAX_TOTAL_BYTES } from "@/lib/media";
import { blobClientUploadConfigured } from "@/lib/storage";
import {
  DEFAULT_WHATSAPP_MESSAGE,
  formatPhone,
  telHref,
  whatsappHref,
} from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: "Apply Online",
    description: `Complete an online admission application for ${settings.schoolName}, Igoba, Akure North, Ondo State.`,
    alternates: { canonical: "/apply" },
  };
}

type Props = { searchParams: Promise<{ programme?: string }> };

export default async function ApplyPage({ searchParams }: Props) {
  const [{ programme }, settings, options] = await Promise.all([
    searchParams,
    getSettings(),
    getProgrammeOptions(),
  ]);
  const defaultProgramme = typeof programme === "string" ? programme : undefined;

  return (
    <>
      <PageHero
        eyebrow="Admissions"
        title="Apply Online"
        subtitle="Share your child's details and the school will contact you to confirm availability, requirements and the next steps."
        image="/images/students-group.jpg"
        imageAlt="Pupils at Treasure-Gold Academy"
        breadcrumb="Apply online"
      >
        <div className="flex flex-wrap gap-3">
          <Link href="#application" className="btn-primary">
            Start the application <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/admissions" className="btn-ghost-light">
            Admissions overview
          </Link>
        </div>
      </PageHero>

      <section id="application" className="section scroll-mt-28 bg-white">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-8">
              <Reveal>
                <ApplicationForm
                  programmeOptions={options}
                  phonePrimary={settings.phonePrimary}
                  whatsappNumber={settings.whatsappNumber}
                  whatsappMessage={DEFAULT_WHATSAPP_MESSAGE}
                  defaultProgramme={defaultProgramme}
                  directUpload={blobClientUploadConfigured()}
                  maxFileMb={Math.round(APPLICATION_MAX_FILE_BYTES / 1024 / 1024)}
                  maxTotalMb={Math.round(APPLICATION_MAX_TOTAL_BYTES / 1024 / 1024)}
                />
              </Reveal>
            </div>

            <aside className="space-y-4 lg:col-span-4">
              <Reveal delay={0.06} className="rounded-[1.75rem] border border-line bg-cream-50 p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-soft">
                <p className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">
                  <ClipboardList className="h-4 w-4" /> Before you start
                </p>
                <ul className="mt-4 space-y-3 text-sm leading-6 text-ink/75">
                  {[
                    "Your child's date of birth and current class",
                    "The name of their current or previous school",
                    "A phone number the school can reach you on",
                    "Optional: birth certificate and last report card",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Reveal>

              <Reveal delay={0.1} className="rounded-[1.75rem] bg-navy p-6 text-white shadow-lift">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">Need help?</p>
                <h2 className="mt-2 font-display text-xl font-bold text-white">Prefer to talk to someone?</h2>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Call or message the school office and a member of the team will guide you through the application.
                </p>
                <div className="mt-4 space-y-2">
                  <a href={telHref(settings.phonePrimary)} className="btn-primary w-full">
                    <Phone className="h-4 w-4" /> {formatPhone(settings.phonePrimary)}
                  </a>
                  <a
                    href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost-light w-full"
                  >
                    <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                  </a>
                </div>
              </Reveal>

              <Reveal delay={0.14} className="rounded-[1.75rem] border border-line bg-white p-6">
                <p className="inline-flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">
                  <ShieldCheck className="h-4 w-4" /> Your information
                </p>
                <p className="mt-3 text-xs leading-6 text-muted">
                  Applications and documents are private. Only authorised admissions staff can open them, and they are
                  never published on this website. You can ask the school to correct or delete your details at any
                  time.
                </p>
                <Link href="/privacy" className="link-arrow mt-3 text-xs">
                  Read the privacy policy <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Reveal>

              <Reveal delay={0.18} className="rounded-[1.75rem] border border-line bg-cream-50 p-6">
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Just enquiring?</p>
                <p className="mt-2 text-sm leading-6 text-ink/75">
                  Not ready to apply yet? Send a short enquiry instead and the school will answer your questions first.
                </p>
                <Link href="/admissions" className="link-arrow mt-3 text-xs">
                  Make an enquiry <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Reveal>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
