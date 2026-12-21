"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight, MapPin, Menu, MessageCircle, Phone, X } from "lucide-react";
import { telHref, whatsappHref, DEFAULT_WHATSAPP_MESSAGE, formatPhone, cn } from "@/lib/utils";

export type HeaderSettings = {
  schoolName: string;
  motto: string;
  logoUrl: string;
  address: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
};

export type ActiveAnnouncement = {
  title: string;
  message: string;
  linkLabel: string | null;
  linkUrl: string | null;
} | null;

const NAV = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Academics", href: "/academics" },
  { label: "Admissions", href: "/admissions" },
  { label: "Life at School", href: "/life-at-school" },
  { label: "News", href: "/news" },
  { label: "Events", href: "/events" },
  { label: "Portal", href: "/portal/login" },
  { label: "Contact", href: "/contact" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header({
  settings,
  announcement,
}: {
  settings: HeaderSettings;
  announcement: ActiveAnnouncement;
}) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50">
      {announcement ? (
        <div className="bg-gold text-navy">
          <div className="container-x flex items-center justify-between gap-4 py-2 text-xs sm:text-[0.8rem]">
            <p className="font-semibold">
              <span className="mr-2 hidden rounded-full bg-navy px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wider text-gold sm:inline">
                Notice
              </span>
              {announcement.message}
            </p>
            {announcement.linkUrl && announcement.linkLabel ? (
              <Link
                href={announcement.linkUrl}
                className="hidden shrink-0 items-center gap-1 font-bold underline decoration-navy/30 underline-offset-4 hover:decoration-navy sm:inline-flex"
              >
                {announcement.linkLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="hidden bg-navy text-white/80 md:block">
        <div className="container-x flex items-center justify-between gap-6 py-1.5 text-[0.72rem]">
          <div className="flex items-center gap-5">
            <a href={telHref(settings.phonePrimary)} className="inline-flex items-center gap-1.5 transition hover:text-gold">
              <Phone className="h-3.5 w-3.5 text-gold" />
              {formatPhone(settings.phonePrimary)}
            </a>
            <a
              href={telHref(settings.phoneSecondary)}
              className="inline-flex items-center gap-1.5 transition hover:text-gold"
            >
              <Phone className="h-3.5 w-3.5 text-gold" />
              {formatPhone(settings.phoneSecondary)}
            </a>
            <span className="hidden items-center gap-1.5 lg:inline-flex">
              <MapPin className="h-3.5 w-3.5 text-gold" />
              {settings.address}
            </span>
          </div>
          <p className="font-semibold uppercase tracking-[0.18em] text-gold">{settings.motto}</p>
        </div>
      </div>

      <div
        className={cn(
          "border-b border-line/80 bg-white/95 backdrop-blur transition-shadow",
          scrolled && "shadow-[0_10px_30px_-20px_rgba(7,26,74,0.5)]"
        )}
      >
        <nav className="container-x" aria-label="Main navigation">
          <div className={cn("flex items-center justify-between gap-4 transition-all", scrolled ? "py-2" : "py-3")}>
            <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={`${settings.schoolName} home`}>
              <span
                className={cn(
                  "relative shrink-0 overflow-hidden rounded-full border border-gold/30 bg-cream p-1 shadow-sm transition-all",
                  scrolled ? "h-11 w-11" : "h-14 w-14"
                )}
              >
                <Image
                  src={settings.logoUrl}
                  alt={`${settings.schoolName} crest`}
                  fill
                  sizes="56px"
                  className="object-contain p-0.5"
                  priority
                />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-display text-[1.02rem] font-bold leading-tight text-navy sm:text-xl">
                  {settings.schoolName}
                </span>
                <span className="block truncate text-[0.6rem] font-bold uppercase tracking-[0.16em] text-muted sm:text-[0.65rem] lg:hidden xl:block">
                  {settings.motto}
                </span>
              </span>
            </Link>

            <div className="hidden items-center gap-4 lg:flex xl:gap-6">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nav-link whitespace-nowrap"
                  data-active={isActive(pathname, item.href)}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Link href="/apply" className="btn-primary btn-sm hidden lg:inline-flex xl:hidden">
                Apply
              </Link>
              <Link href="/admissions" className="btn-primary btn-sm hidden xl:inline-flex">
                Enquire About Admission
              </Link>
              <button
                type="button"
                onClick={() => setOpen((value) => !value)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-navy transition hover:bg-cream lg:hidden"
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-50 lg:hidden"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div
              className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col overflow-y-auto bg-navy text-white shadow-2xl"
              initial={reduced ? false : { x: "100%" }}
              animate={{ x: 0 }}
              exit={reduced ? undefined : { x: "100%" }}
              transition={{ type: "tween", duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="relative h-11 w-11 overflow-hidden rounded-full bg-cream p-1">
                    <Image src={settings.logoUrl} alt="" fill sizes="44px" className="object-contain" />
                  </span>
                  <div>
                    <p className="font-display text-lg font-bold leading-tight">{settings.schoolName}</p>
                    <p className="text-[0.6rem] uppercase tracking-[0.18em] text-gold">{settings.motto}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 hover:bg-white/10"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 px-3 py-4" aria-label="Mobile navigation">
                <ul className="space-y-1">
                  {NAV.map((item, index) => (
                    <motion.li
                      key={item.href}
                      initial={reduced ? false : { opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + index * 0.04, duration: 0.3 }}
                    >
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center justify-between rounded-xl px-4 py-3 text-[0.95rem] font-semibold transition",
                          isActive(pathname, item.href)
                            ? "bg-white/10 text-gold"
                            : "text-white/90 hover:bg-white/5 hover:text-white"
                        )}
                        aria-current={isActive(pathname, item.href) ? "page" : undefined}
                      >
                        {item.label}
                        <ChevronRight className="h-4 w-4 opacity-60" />
                      </Link>
                    </motion.li>
                  ))}
                </ul>
              </nav>

              <div className="space-y-3 border-t border-white/10 px-5 py-5">
                <Link href="/admissions" className="btn-primary w-full">
                  Enquire About Admission
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <a href={telHref(settings.phonePrimary)} className="btn-ghost-light btn-sm w-full">
                    <Phone className="h-4 w-4" /> Call
                  </a>
                  <a
                    href={whatsappHref(settings.whatsappNumber, DEFAULT_WHATSAPP_MESSAGE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost-light btn-sm w-full"
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </a>
                </div>
                <p className="pt-1 text-center text-[0.68rem] leading-relaxed text-white/50">
                  {settings.address}
                </p>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
