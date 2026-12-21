import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, UserRound } from "lucide-react";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { AdmissionCta } from "@/components/sections/AdmissionCta";
import { Reveal } from "@/components/ui/Reveal";
import { ArticleBody } from "@/components/ui/ArticleBody";
import { NewsCard } from "@/components/cards/NewsCard";
import { ShareLinks } from "@/components/news/ShareLinks";
import { getNews, getNewsBySlug, getSettings } from "@/lib/content";
import { formatDate } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) return { title: "Update not found" };
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    alternates: { canonical: `/news/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt ?? undefined,
      publishedTime: post.publishedAt?.toISOString(),
      images: post.imageUrl ? [{ url: post.imageUrl, alt: post.imageAlt ?? post.title }] : undefined,
    },
  };
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  const [post, settings, all] = await Promise.all([getNewsBySlug(slug), getSettings(), getNews({ limit: 4 })]);
  if (!post) notFound();

  const related = all.filter((item) => item.id !== post.id).slice(0, 3);
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
        <div className="container-x relative py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[0.7rem] text-white/50 sm:text-xs">
            <Link href="/" className="hover:text-gold">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/news" className="hover:text-gold">News</Link>
            <span aria-hidden="true">/</span>
            <span className="line-clamp-1 text-gold">{post.title}</span>
          </nav>
          <div className="mt-6 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-wider text-white/50">
              {post.category ? (
                <span className="rounded-full bg-gold px-2.5 py-1 text-[0.62rem] font-bold text-navy">{post.category}</span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-gold" /> {formatDate(post.publishedAt)}
              </span>
              {post.authorDisplayName ? (
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5 text-gold" /> {post.authorDisplayName}
                </span>
              ) : null}
            </div>
            <h1 className="mt-4 font-display text-[2.2rem] font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
              {post.title}
            </h1>
            {post.excerpt ? <p className="mt-4 text-base leading-8 text-white/65">{post.excerpt}</p> : null}
          </div>
        </div>
      </section>

      <article className="section bg-white">
        <div className="container-x">
          <div className="mx-auto max-w-3xl">
            <Link href="/news" className="link-arrow">
              <ArrowLeft className="h-4 w-4" /> All updates
            </Link>

            {post.imageUrl ? (
              <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-[1.75rem] bg-navy shadow-soft">
                <Image
                  src={post.imageUrl}
                  alt={post.imageAlt ?? post.title}
                  fill
                  sizes="(min-width: 768px) 768px, 100vw"
                  className="object-cover"
                  priority
                />
              </div>
            ) : null}

            <div className="mt-8">
              <ArticleBody content={post.body} />
            </div>

            <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <ShareLinks url={`${base}/news/${post.slug}`} title={post.title} />
              <Link href="/admissions#enquiry" className="btn-navy btn-sm">
                Admission enquiry <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </article>

      {related.length ? (
        <section className="section-tight bg-cream-50">
          <div className="container-x">
            <Reveal>
              <SectionHeading eyebrow="Keep reading" title="More School Updates" />
            </Reveal>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 0.06}>
                  <NewsCard post={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <AdmissionCta settings={settings} />
    </>
  );
}
