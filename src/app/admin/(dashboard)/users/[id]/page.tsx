import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { UserForm } from "@/components/admin/UserForm";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireCapability("users:manage");
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) notFound();

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/users" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All staff accounts
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">{user.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {user.email} · created {formatDateTime(user.createdAt)}
        </p>
      </div>
      <UserForm user={user} isSelf={user.id === actor.id} />
    </div>
  );
}
