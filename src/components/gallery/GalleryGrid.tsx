"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type GalleryItem = {
  id: string;
  imageUrl: string;
  altText: string;
  caption: string | null;
  category: string;
};

export function GalleryGrid({
  images,
  showFilters = true,
  limit,
  className,
}: {
  images: GalleryItem[];
  showFilters?: boolean;
  limit?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [category, setCategory] = useState("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(images.map((image) => image.category)));
    return ["All", ...unique];
  }, [images]);

  const filtered = useMemo(() => {
    const list = category === "All" ? images : images.filter((image) => image.category === category);
    return limit ? list.slice(0, limit) : list;
  }, [category, images, limit]);

  const close = useCallback(() => setActiveIndex(null), []);
  const next = useCallback(() => {
    setActiveIndex((index) => (index === null ? null : (index + 1) % filtered.length));
  }, [filtered.length]);
  const previous = useCallback(() => {
    setActiveIndex((index) => (index === null ? null : (index - 1 + filtered.length) % filtered.length));
  }, [filtered.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") previous();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeIndex, close, next, previous]);

  if (!images.length) {
    return (
      <div className="rounded-3xl border border-dashed border-line bg-cream-50 p-10 text-center">
        <p className="font-display text-xl text-navy">School photos coming soon</p>
        <p className="mt-2 text-sm text-muted">
          Approved photographs of school life will appear here as the school publishes them.
        </p>
      </div>
    );
  }

  const active = activeIndex === null ? null : filtered[activeIndex];

  return (
    <div className={className}>
      {showFilters && categories.length > 2 ? (
        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter photos by category">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={category === item}
              onClick={() => setCategory(item)}
              className={cn(
                "min-h-[2.5rem] rounded-full border px-4 py-2 text-xs font-bold transition-all duration-300 hover:-translate-y-0.5",
                category === item
                  ? "border-navy bg-navy text-white shadow-soft"
                  : "border-line bg-white text-navy hover:border-gold hover:bg-cream hover:shadow-soft"
              )}
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}

      <div className="grid auto-rows-[9.5rem] grid-cols-2 gap-3 sm:auto-rows-[11rem] sm:gap-4 lg:grid-cols-4">
        {filtered.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            className={cn(
              "group relative overflow-hidden rounded-2xl bg-navy text-left focus-visible:outline-offset-4",
              index === 0 && filtered.length > 2 ? "col-span-2 row-span-2" : ""
            )}
            aria-label={`View photo: ${image.caption ?? image.altText}`}
          >
            <Image
              src={image.imageUrl}
              alt={image.altText}
              fill
              sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
              className="object-cover transition duration-700 ease-out group-hover:scale-110"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-navy/85 via-navy/10 to-transparent opacity-80 transition duration-500 group-hover:opacity-100" />
            <span className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold via-gold-400 to-gold transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:p-4">
              <span>
                <span className="block text-[0.6rem] font-bold uppercase tracking-[0.16em] text-gold">
                  {image.category}
                </span>
                {image.caption ? (
                  <span className="mt-0.5 block text-xs font-semibold leading-snug text-white sm:text-sm">
                    {image.caption}
                  </span>
                ) : null}
              </span>
              <span className="mb-0.5 inline-flex h-7 w-7 shrink-0 translate-y-1 items-center justify-center rounded-full bg-gold text-navy opacity-0 shadow-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <Expand className="h-3.5 w-3.5" />
              </span>
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {active ? (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/95 p-4"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
          >
            <button
              type="button"
              className="absolute inset-0 cursor-zoom-out"
              onClick={close}
              aria-label="Close photo viewer"
              tabIndex={-1}
            />
            <div className="relative z-10 w-full max-w-4xl">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-navy-900">
                <Image src={active.imageUrl} alt={active.altText} fill sizes="90vw" className="object-contain" />
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold">{active.category}</p>
                  {active.caption ? <p className="mt-1 text-sm text-white/85">{active.caption}</p> : null}
                  <p className="mt-1 text-xs text-white/45">
                    {(activeIndex ?? 0) + 1} of {filtered.length}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={previous}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={close}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy transition hover:bg-gold"
                    aria-label="Close photo viewer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
