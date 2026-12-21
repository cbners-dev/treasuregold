import Link from "next/link";
import Image from "next/image";
import { Facebook, Instagram, LogIn, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";
import type { SiteSettings } from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE, telHref, whatsappHref, formatPhone } from "@/lib/utils";

const explore = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Academics", href: "/academics" },
  { label: "Admissions", href: "/admissions" },
  { label: "Life at School", href: "/life-at-school" },
];

const school = [
  { label: "News & Updates", href: "/news" },
  { label: "Events & Calendar", href: "/events" },
  { label: "Contact Us", href: "/contact" },
  { label: "Admission Enquiry", href: "/admissions#enquiry" },
  { label: "Apply Online", href: "/apply" },
  { label: "Portal Login", href: "/portal/login" },
  { label: "Privacy Policy", href: "/privacy" },
];

export function Footer({ settings }: { settings: SiteSettings }) {
  const year = new Date().getFullYear();
  const socials = [
    { href: settings.facebookUrl, label: "Facebook", Icon: Facebook },
    { href: settings.instagramUrl, label: "Instagram", Icon: Instagram },
    { href: settings.xUrl, label: "X (Twitter)", Icon: Facebook },
    { href: settings.youtubeUrl, label: "YouTube", Icon: Youtube },
  ].filter((item) => Boolean(item.href));

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white">
      <div className="h-1 w-full bg-gradient-to-r from-gold via-gold-400 to-gold bg-[length:200%_100%] animate-gradient-x" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold/5 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-[0.07]" aria-hidden="true" />
      <div className="container-x relative py-10 sm:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Link href="/" className="group inline-flex items-center gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-gold/40 bg-cream p-1 transition-transform duration-500 group-hover:rotate-3 group-hover:scale-105">
                <Image src={settings.logoUrl} alt={`${settings.schoolName} crest`} fill sizes="56px" className="object-contain" />
              </span>
              <span>
                <span className="block font-display text-xl font-bold leading-tight transition-colors duration-300 group-hover:text-gold">
                  {settings.schoolName}
                </span>
                <span className="block text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">
                  {settings.motto}
                </span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-7 text-white/65">
              A caring learning community committed to academic excellence, discipline, creativity, and values that
              prepare children for a brighter tomorrow.
            </p>

            <div className="mt-4 space-y-2.5 text-sm text-white/70">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{settings.address}</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={telHref(settings.phonePrimary)}
                  className="inline-flex items-center gap-2 transition-all duration-300 hover:translate-x-0.5 hover:text-gold"
                >
                  <Phone className="h-4 w-4 text-gold" />
                  {formatPhone(settings.phonePrimary)}
                </a>
                <a
                  href={telHref(settings.phoneSecondary)}
                  className="inline-flex items-center gap-2 transition-all duration-300 hover:translate-x-0.5 hover:text-gold"
                >
                  <Phone className="h-4 w-4 text-gold" />
                  {formatPhone(settings.phoneSecondary)}
                </a>
              </div>
              {settings.officialEmail ? (
                <a
                  href={`mailto:${settings.officialEmail}`}
                  className="flex items-center gap-2.5 transition-all duration-300 hover:translate-x-0.5 hover:text-gold"
                >
                  <Mail className="h-4 w-4 text-gold" />
                  {settings.officialEmail}
                </a>
              ) : null}
            </div>

            {socials.length ? (
              <div className="mt-4 flex items-center gap-2">
                {socials.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href!}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold/10 hover:text-gold hover:shadow-gold"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold">Explore</h2>
            <ul className="mt-3.5 space-y-2 text-sm text-white/65">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-block transition-all duration-300 hover:translate-x-1 hover:text-gold"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold">School</h2>
            <ul className="mt-3.5 space-y-2 text-sm text-white/65">
              {school.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 transition-all duration-300 hover:translate-x-1 hover:text-gold"
                  >
                    {item.href === "/portal/login" ? <LogIn className="h-3.5 w-3.5 text-gold" /> : null}
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-[0.7rem] font-bold uppercase tracking-[0.2em] text-gold">Admissions</h2>
            <p className="mt-3.5 text-sm leading-7 text-white/65">
              Speak with our team about classes, requirements and enrolment. We are happy to help.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/admissions#enquiry" className="btn-primary btn-sm w-full">
                Make an Enquiry
              </Link>
              <a
                href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost-light btn-sm w-full"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
              <a href={telHref(settings.phonePrimary)} className="btn-ghost-light btn-sm w-full">
                <Phone className="h-4 w-4" /> Call the School
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.schoolName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/portal/login" className="inline-flex items-center gap-1.5 font-semibold text-white/70 transition hover:text-gold">
              <LogIn className="h-3.5 w-3.5 text-gold" /> Portal Login
            </Link>
            <span className="hidden sm:inline">•</span>
            <Link href="/privacy" className="transition hover:text-gold">
              Privacy Policy
            </Link>
            <span className="hidden sm:inline">•</span>
            <p className="font-display italic text-gold/80">{settings.motto}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
