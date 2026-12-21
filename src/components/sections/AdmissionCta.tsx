import Link from "next/link";
import Image from "next/image";
import { ArrowRight, LogIn, MessageCircle, Phone } from "lucide-react";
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
        <Reveal className="group relative overflow-hidden rounded-[2rem] bg-navy px-5 py-10 text-white shadow-lift sm:rounded-[2.5rem] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-gold/15 blur-3xl transition-transform duration-700 group-hover:scale-110 motion-safe:animate-float-slow"
            aria-hidden="true"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold-400 to-gold bg-[length:200%_100%] motion-safe:animate-gradient-x" aria-hidden="true" />
          <Image
            src={settings.logoUrl}
            alt=""
            width={220}
            height={220}
            className="pointer-events-none absolute -right-12 -top-14 hidden h-56 w-56 object-contain opacity-[0.07] transition-transform duration-700 group-hover:rotate-6 group-hover:scale-105 sm:block"
          />
          <div className="relative grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-8">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2.5 text-[0.66rem] font-bold uppercase tracking-[0.2em] text-gold sm:text-[0.7rem] sm:tracking-[0.22em]">
                <span className="h-px w-7 bg-gold sm:w-8" />
                Admissions
              </p>
              <h2 className="mt-2.5 font-display text-[1.65rem] font-bold leading-tight text-white sm:mt-3 sm:text-[2.25rem]">
                {heading}
              </h2>
              <p className="mt-3 max-w-xl text-[0.92rem] leading-7 text-white/65 sm:mt-4 sm:text-base sm:leading-8">{body}</p>
              <Link
                href="/portal/login"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 transition-colors hover:text-gold"
              >
                <LogIn className="h-3.5 w-3.5 text-gold" /> Already part of our school? Portal Login
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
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
