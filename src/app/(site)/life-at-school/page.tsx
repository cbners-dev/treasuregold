import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";
import { PageHero } from "@/components/sections/PageHero";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { AdmissionCta } from "@/components/sections/AdmissionCta";
import { Reveal } from "@/components/ui/Reveal";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { getGallery, getPageBySlug, getSettings, toSectionMap } from "@/lib/content";

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([getPageBySlug("life-at-school"), getSettings()]);
  return {
    title: page?.seoTitle ?? "Life at School",
    description:
      page?.seoDescription ??
      `Photos and stories from everyday life at ${settings.schoolName} — classroom learning, the computer room, school gatherings and more.`,
    alternates: { canonical: "/life-at-school" },
  };
}

export default async function LifeAtSchoolPage() {
  const [page, settings, gallery] = await Promise.all([
    getPageBySlug("life-at-school"),
    getSettings(),
    getGallery(),
  ]);
  const s = toSectionMap(page?.sections);
  const images = gallery.map((image) => ({
    id: image.id,
    imageUrl: image.imageUrl,
    altText: image.altText,
    caption: image.caption,
    category: image.category,
  }));

  const categories = Array.from(new Set(images.map((image) => image.category)));

  return (
    <>
      <PageHero
        eyebrow={s.hero?.eyebrow ?? "Life at school"}
        title={s.hero?.heading ?? "Where Learning Feels Alive"}
        subtitle={
          s.hero?.subheading ??
          "A look at the everyday moments that shape our community — lessons, play, the computer room, gatherings and celebrations."
        }
        image={s.hero?.imageUrl ?? "/images/school-gathering.jpg"}
        imageAlt={s.hero?.imageAlt ?? "Treasure-Gold Academy school gathering"}
        breadcrumb="Life at School"
      >
        <div className="flex flex-wrap items-center gap-3">
          <a href="#gallery" className="btn-primary">
            Browse photos <ArrowRight className="h-4 w-4" />
          </a>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-white/60">
            <Camera className="h-4 w-4 text-gold" /> School-approved photographs only
          </span>
        </div>
      </PageHero>

      <section className="section-tight bg-white">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <Reveal>
                <SectionHeading
                  eyebrow={s.intro?.eyebrow ?? "Our community"}
                  title={s.intro?.heading ?? "More Than Lessons"}
                  description={s.intro?.subheading ?? undefined}
                />
              </Reveal>
            </div>
            <div className="lg:col-span-6">
              <Reveal delay={0.08} className="max-w-prose">
                <p className="text-[1.02rem] leading-8 text-ink/75">
                  {s.intro?.body ??
                    "School life at Treasure-Gold Academy is built around care, curiosity and character. Children learn in classrooms and beyond them — in the computer room, during play, at gatherings and through creative activities. Every photograph published here is approved for use by the school."}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <span key={category} className="rounded-full border border-line bg-cream-50 px-3 py-1.5 text-[0.68rem] font-semibold text-navy">
                      {category}
                    </span>
                  ))}
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section id="gallery" className="section scroll-mt-28 bg-cream-50">
        <div className="container-x">
          <Reveal>
            <SectionHeading
              eyebrow="Photo gallery"
              title="Moments from School Life"
              description="Use the filters to explore photos by category. Select any photo to view it larger."
            />
          </Reveal>
          <div className="mt-8">
            <GalleryGrid images={images} />
          </div>
          <Reveal delay={0.1}>
            <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center">
              <p className="text-xs leading-6 text-muted">
                Parents who would like a photograph of their child removed from the website can contact the school and we
                will act promptly.
              </p>
              <Link href="/contact" className="link-arrow shrink-0">
                Contact the school <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <AdmissionCta
        settings={settings}
        heading="Visit Us and See for Yourself"
        body="Photos only tell part of the story. Arrange a visit and meet the people who make our school a caring place to learn."
      />
    </>
  );
}
