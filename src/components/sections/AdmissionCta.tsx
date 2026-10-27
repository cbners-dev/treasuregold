import Link from "next/link";
import Image from "next/image";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE, telHref, whatsappHref } from "@/lib/utils";
import { Reveal } from "@/components/ui/Reveal";

export function AdmissionCta({
  settings,
  heading = "Take the Next Step in Your Child's Journey",
  body = "Speak with our school team to learn more about classes, admission requirements, and the enrolment process.",
}: {
  settings: SiteSettings;
  heading?: string;
  body?: string;
}) {
  return (
    <section className="section bg-cream">
      <div className="container-x">
        <Reveal className="relative overflow-hidden rounded-[2.5rem] bg-navy px-6 py-12 text-white sm:px-12 sm:py-16 lg:px-16">
          <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-gold/15 blur-3xl"
            aria-hidden="true"
          />
          <Image
            src={settings.logoUrl}
            alt=""
            width={220}
            height={220}
            className="pointer-events-none absolute -bottom-10 right-4 hidden h-52 w-52 object-contain opacity-[0.08] sm:block"
          />
          <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2.5 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-gold">
                <span className="h-px w-8 bg-gold" />
                Admissions
              </p>
              <h2 className="mt-3 font-display text-[1.9rem] font-bold leading-tight text-white sm:text-4xl">
                {heading}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-8 text-white/65 sm:text-base">{body}</p>
            </div>
            <div className="flex flex-col gap-3 lg:col-span-5 lg:items-end">
              <Link href="/admissions#enquiry" className="btn-primary w-full sm:w-auto">
                Make an Admission Enquiry <ArrowRight className="h-4 w-4" />
              </Link>
              <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
                <a href={telHref(settings.phonePrimary)} className="btn-ghost-light">
                  <Phone className="h-4 w-4" /> Call
                </a>
                <a
                  href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost-light"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
