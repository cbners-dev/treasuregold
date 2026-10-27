import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { NewsForm } from "@/components/admin/NewsForm";

export const dynamic = "force-dynamic";

export default async function NewNewsPage() {
  await requireCapability("news:write");

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/news" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All news &amp; updates
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">New article</h1>
        <p className="mt-1 text-sm text-muted">
          Saved as a draft unless you choose Published. Drafts are never visible on the public website.
        </p>
      </div>
      <NewsForm />
    </div>
  );
}
