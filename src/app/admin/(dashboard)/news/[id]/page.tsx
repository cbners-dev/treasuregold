import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NewsForm } from "@/components/admin/NewsForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteNewsPost } from "@/app/actions/admin-content";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability("news:write");
  const { id } = await params;
  const post = await prisma.newsPost.findUnique({ where: { id } });
  if (!post) notFound();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/admin/news" className="link-arrow">
            <ArrowLeft className="h-4 w-4" /> All news &amp; updates
          </Link>
          <h1 className="mt-2 truncate font-display text-2xl font-bold text-navy">{post.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {post.status === "PUBLISHED" ? "Live on the website" : post.status.toLowerCase()} · last updated{" "}
            {formatDateTime(post.updatedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {post.status === "PUBLISHED" ? (
            <Link href={`/news/${post.slug}`} target="_blank" rel="noopener noreferrer" className="admin-btn-outline">
              View article <ExternalLink className="h-4 w-4" />
            </Link>
          ) : null}
          <ActionButton
            action={deleteNewsPost}
            id={post.id}
            label="Delete article"
            confirmMessage={`Delete “${post.title}”? This cannot be undone.`}
          />
        </div>
      </div>
      <NewsForm post={post} />
    </div>
  );
}
