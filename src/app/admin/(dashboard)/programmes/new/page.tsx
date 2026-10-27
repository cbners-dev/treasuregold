import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { ProgrammeForm } from "@/components/admin/ProgrammeForm";

export const dynamic = "force-dynamic";

export default async function NewProgrammePage() {
  await requireCapability("programmes:write");

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/programmes" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All programmes
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">New programme</h1>
        <p className="mt-1 text-sm text-muted">Create a class stage with its own public detail page.</p>
      </div>
      <ProgrammeForm />
    </div>
  );
}
