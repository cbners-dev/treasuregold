import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/utils";

export type NewsCardData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  category: string | null;
  publishedAt: Date | null;
};

export function NewsCard({ post, compact = false }: { post: NewsCardData; compact?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-line bg-white shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/news/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-navy">
        {post.imageUrl ? (
          <Image
            src={post.imageUrl}
            alt={post.imageAlt ?? ""}
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#123070,#071A4A)]">
            <span className="font-display text-lg italic text-gold/60">Treasure-Gold Academy</span>
          </div>
        )}
        {post.category ? (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[0.6rem] font-bold uppercase tracking-wider text-navy">
            {post.category}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-muted">
          <CalendarDays className="h-3.5 w-3.5 text-gold" />
          {formatDate(post.publishedAt)}
        </p>
        <h3 className="mt-2 font-display text-xl font-bold leading-snug text-navy">
          <Link href={`/news/${post.slug}`} className="transition hover:text-gold-600">
            {post.title}
          </Link>
        </h3>
        {!compact && post.excerpt ? <p className="mt-2 flex-1 text-sm leading-7 text-muted">{post.excerpt}</p> : null}
        <Link href={`/news/${post.slug}`} className="link-arrow mt-4">
          Read update <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
