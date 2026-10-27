import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionButton } from "@/components/admin/ActionButton";
import { deleteProgramme } from "@/app/actions/admin-content";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
  ARCHIVED: "bg-slate-100 text-slate-600",
};

export default async function AdminProgrammesPage() {
  await requireCapability("programmes:write");
  const programmes = await prisma.programme.findMany({ orderBy: { displayOrder: "asc" } });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Programmes</h1>
          <p className="mt-1 text-sm text-muted">
            The class stages shown on the home page and academics page. Published programmes get their own page.
          </p>
        </div>
        <Link href="/admin/programmes/new" className="admin-btn-gold">
          <Plus className="h-4 w-4" /> New programme
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {programmes.length ? (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Programme</th>
                  <th>Grade range</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {programmes.map((programme) => (
                  <tr key={programme.id}>
                    <td className="text-muted">{programme.displayOrder}</td>
                    <td>
                      <p className="font-semibold text-navy">{programme.name}</p>
                      <p className="text-[0.68rem] text-muted">/academics/{programme.slug}</p>
                    </td>
                    <td className="text-xs text-muted">{programme.gradeRange}</td>
                    <td>
                      <span className={`badge ${STATUS_STYLES[programme.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {programme.status.toLowerCase()}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(programme.updatedAt)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/programmes/${programme.id}`} className="admin-btn-outline !px-2.5 !py-1.5 text-xs">
                          Edit <ArrowUpRight className="h-3 w-3" />
                        </Link>
                        <ActionButton
                          action={deleteProgramme}
                          id={programme.id}
                          label="Delete"
                          confirmMessage={`Delete ${programme.name}? This removes its public page too.`}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-12 text-center text-sm text-muted">No programmes yet. Create the first one.</div>
        )}
      </div>
    </div>
  );
}
