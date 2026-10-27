import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-24 bottom-10 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="relative h-14 w-14 overflow-hidden rounded-full border border-gold/40 bg-cream p-1">
              <Image src="/images/crest.png" alt="Treasure-Gold Academy crest" fill sizes="56px" className="object-contain" />
            </span>
            <span>
              <span className="block font-display text-xl font-bold leading-tight">Treasure-Gold Academy</span>
              <span className="block text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold">
                God Is Our Knowledge Instructor
              </span>
            </span>
          </Link>
        </div>

        <div className="relative max-w-md">
          <p className="inline-flex items-center gap-2.5 text-[0.68rem] font-bold uppercase tracking-[0.24em] text-gold">
            <span className="h-px w-8 bg-gold" /> Staff area
          </p>
          <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-white">
            Keep the school&apos;s story <span className="italic text-gold">current</span>.
          </h1>
          <p className="mt-4 text-sm leading-8 text-white/60">
            Publish announcements, update class information, manage the photo gallery and respond to admission
            enquiries — all without touching any code.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/70">
            <ShieldCheck className="h-4 w-4 text-gold" /> Secure, role-based access
          </div>
        </div>

        <p className="relative text-xs text-white/35">© {new Date().getFullYear()} Treasure-Gold Academy</p>
      </aside>

      <main className="flex items-center justify-center bg-cream-50 px-5 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-muted transition hover:text-navy">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the website
          </Link>

          <div className="rounded-[1.75rem] border border-line bg-white p-7 shadow-lift sm:p-8">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <span className="relative h-11 w-11 overflow-hidden rounded-full bg-cream p-1">
                <Image src="/images/crest.png" alt="" fill sizes="44px" className="object-contain" />
              </span>
              <div>
                <p className="font-display text-lg font-bold leading-tight text-navy">Treasure-Gold Academy</p>
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-gold">Staff sign in</p>
              </div>
            </div>

            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Welcome back</p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-navy">Sign in to the dashboard</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Use the staff email address and password provided by the school administrator.
            </p>

            <div className="mt-6">
              <LoginForm next={safeNext} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
