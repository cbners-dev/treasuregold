import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type ProgrammeCardData = {
  id: string;
  name: string;
  slug: string;
  gradeRange: string;
  shortDescription: string;
  imageUrl: string | null;
  imageAlt: string | null;
};

export function ProgrammeCard({ programme, className }: { programme: ProgrammeCardData; className?: string }) {
  return (
    <Link
      href={`/academics/${programme.slug}`}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-gold/40 hover:shadow-lift focus-visible:-translate-y-1.5",
        className
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-navy">
        {programme.imageUrl ? (
          <Image
            src={programme.imageUrl}
            alt={programme.imageAlt ?? ""}
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover transition duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-navy to-navy-700">
            <span className="font-display text-2xl italic text-gold/40">Treasure-Gold</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-transparent to-transparent transition-opacity duration-500 group-hover:opacity-80" />
        <span className="absolute bottom-3 left-3 rounded-full bg-gold px-3 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-navy shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5">
          {programme.gradeRange}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="font-display text-xl font-bold text-navy transition-colors duration-300 group-hover:text-gold-600">
          {programme.name}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-7 text-muted">{programme.shortDescription}</p>
        <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-navy">
          <span className="transition-colors duration-300 group-hover:text-gold-600">Learn more</span>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-cream text-gold-600 transition-all duration-300 group-hover:bg-gold group-hover:text-navy">
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </span>
      </div>
      <span
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold via-gold-400 to-gold transition-transform duration-500 group-hover:scale-x-100"
        aria-hidden="true"
      />
    </Link>
  );
}
