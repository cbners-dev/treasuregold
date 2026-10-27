import Link from "next/link";
import { ArrowRight, Home, Phone } from "lucide-react";
import { getSettings } from "@/lib/content";

export default async function NotFound() {
  const settings = await getSettings();

  return (
    <div className="relative flex min-h-screen items-center overflow-hidden bg-navy px-5 py-16 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-gold/10 blur-3xl" />
      <div className="container-x relative">
        <div className="max-w-2xl">
          <p className="font-display text-[6rem] font-bold leading-none text-gold/20 sm:text-[9rem]">404</p>
          <p className="mt-2 inline-flex items-center gap-2.5 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-gold">
            <span className="h-px w-8 bg-gold" /> Page not found
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
            We couldn&apos;t find that page.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-8 text-white/60 sm:text-base">
            The link may be out of date. You can return to the homepage, start an admission enquiry, or contact the school
            and we will point you in the right direction.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/" className="btn-primary">
              <Home className="h-4 w-4" /> Back to home
            </Link>
            <Link href="/admissions#enquiry" className="btn-ghost-light">
              Admission enquiry <ArrowRight className="h-4 w-4" />
            </Link>
            <a href={`tel:${settings.phonePrimary}`} className="btn-ghost-light">
              <Phone className="h-4 w-4" /> {settings.phonePrimary}
            </a>
          </div>
          <p className="mt-8 font-display text-sm italic text-gold/80">{settings.motto}</p>
        </div>
      </div>
    </div>
  );
}
