import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, ChevronRight } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { NewsCard } from "@/components/cards/NewsCard";
import { getNews, getPageBySlug, getSettings, toSectionMap } from "@/lib/content";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("news"), getSettings()]);
  return {
    title: page?.seoTitle ?? "News & Updates",
    description:
      page?.seoDescription ?? `Announcements, events and notices from ${settings.schoolName}, Igoba, Akure North, Ondo State.`,
    alternates: { canonical: "/news" },
  };
}

type Props = { searchParams: Promise<{ category?: string }> };

export default async function NewsPage({ searchParams }: Props) {
  const [{ category }, page, settings, posts] = await Promise.all([
    searchParams,
    getPageBySlug("news"),
    getSettings(),
    getNews(),
  ]);
  const s = toSectionMap(page?.sections);
  const categories = Array.from(new Set(posts.map((post) => post.category).filter(Boolean))) as string[];
  const active = category && categories.includes(category) ? category : "All";
  const filtered = active === "All" ? posts : posts.filter((post) => post.category === active);

  return (
    <>
      <PageHero
        eyebrow={s.hero?.eyebrow ?? "News & updates"}
        title={s.hero?.heading ?? "Stay Connected With School Life"}
        subtitle={
          s.hero?.subheading ??
          "School announcements, events and important notices will be published here by the school team."
        }
        breadcrumb="News & Updates"
      />

      <section className="section bg-white">
        <div className="container-x">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <Reveal>
              <SectionHeading
                eyebrow="From the school"
                title={s.hero?.secondaryLabel ?? "Latest Updates"}
                description="Only published updates from the school appear here."
              />
            </Reveal>
            {categories.length > 1 ? (
              <Reveal delay={0.06}>
                <div className="flex flex-wrap gap-2">
                  {["All", ...categories].map((item) => (
                    <Link
                      key={item}
                      href={item === "All" ? "/news" : `/news?category=${encodeURIComponent(item)}`}
                      className={cn(
                        "min-h-[2.5rem] rounded-full border px-3.5 py-2 text-xs font-bold transition-all duration-300 hover:-translate-y-0.5",
                        active === item
                          ? "border-navy bg-navy text-white shadow-soft"
                          : "border-line bg-white text-navy hover:border-gold hover:bg-cream hover:shadow-soft"
                      )}
                    >
                      {item}
                    </Link>
                  ))}
                </div>
              </Reveal>
            ) : null}
          </div>

          {filtered.length ? (
            <div className="mt-8 grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((post, index) => (
                <Reveal key={post.id} delay={Math.min(index * 0.05, 0.25)}>
                  <NewsCard post={post} />
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal className="mt-8">
              <div className="mx-auto max-w-2xl rounded-[2rem] border border-dashed border-line bg-cream-50 px-6 py-12 text-center">
                <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-gold-600 shadow-sm">
                  <Bell className="h-6 w-6" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-bold text-navy">No updates published yet</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">
                  When the school publishes an announcement, event or notice, it will appear here. In the meantime, you
                  can contact the school directly with any question.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link href="/contact" className="btn-navy btn-sm">
                    Contact the school <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/admissions#enquiry" className="btn-outline btn-sm">
                    Admission enquiry
                  </Link>
                </div>
              </div>
            </Reveal>
          )}

          <div className="mt-9 flex items-center justify-center">
            <Link href="/admissions" className="inline-flex items-center gap-2 text-sm font-semibold text-navy transition-all duration-300 hover:gap-3 hover:text-gold-600">
              Thinking about admission? Start here <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section className="section-tight bg-cream-100">
        <div className="container-x">
          <div className="flex flex-col items-start justify-between gap-5 rounded-[1.75rem] border border-line bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lift sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Stay informed</p>
              <h2 className="mt-1 font-display text-xl font-bold text-navy sm:text-2xl">
                Have a question about an update?
              </h2>
              <p className="mt-1 text-sm text-muted">Call {settings.phonePrimary} and the school team will help.</p>
            </div>
            <Link href="/contact" className="btn-navy btn-sm shrink-0">
              Contact us <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
