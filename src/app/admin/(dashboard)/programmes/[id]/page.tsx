import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProgrammeForm } from "@/components/admin/ProgrammeForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteProgramme } from "@/app/actions/admin-content";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditProgrammePage({ params }: { params: Promise<{ id: string }> }) {
  await requireCapability("programmes:write");
  const { id } = await params;
  const programme = await prisma.programme.findUnique({ where: { id } });
  if (!programme) notFound();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/programmes" className="link-arrow">
            <ArrowLeft className="h-4 w-4" /> All programmes
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold text-navy">{programme.name}</h1>
          <p className="mt-1 text-sm text-muted">Last updated {formatDateTime(programme.updatedAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/academics/${programme.slug}`} target="_blank" rel="noopener noreferrer" className="admin-btn-outline">
            View page <ExternalLink className="h-4 w-4" />
          </Link>
          <ActionButton
            action={deleteProgramme}
            id={programme.id}
            label="Delete programme"
            confirmMessage={`Delete ${programme.name}? This cannot be undone.`}
          />
        </div>
      </div>
      <ProgrammeForm programme={programme} />
    </div>
  );
}
