import Link from "next/link";
import { Download, Filter, Search } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_STYLES,
  APPLICATION_STATUSES,
  can,
} from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

type SearchParams = Promise<{ q?: string; status?: string; programme?: string; page?: string }>;

export default async function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCapability("enquiries:read");
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const status = params.status && APPLICATION_STATUSES.includes(params.status as never) ? params.status : "";
  const programme = (params.programme ?? "").trim();
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const where = {
    ...(status ? { status } : {}),
    ...(programme ? { programmeOfInterest: { contains: programme } } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q } },
            { parentName: { contains: q } },
            { phone: { contains: q } },
            { email: { contains: q } },
            { childName: { contains: q } },
          ],
        }
      : {}),
  };

  const [total, applications, programmes] = await Promise.all([
    prisma.admissionApplication.count({ where }),
    prisma.admissionApplication.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        assignedTo: { select: { name: true } },
        _count: { select: { documents: true } },
      },
    }),
    prisma.admissionApplication.findMany({
      distinct: ["programmeOfInterest"],
      select: { programmeOfInterest: true },
      orderBy: { programmeOfInterest: "asc" },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const query = (overrides: Record<string, string | number>) => {
    const entries: Record<string, string> = {};
    if (q) entries.q = q;
    if (status) entries.status = status;
    if (programme) entries.programme = programme;
    entries.page = String(page);
    Object.entries(overrides).forEach(([key, value]) => {
      if (value === "" || value === 0) delete entries[key];
      else entries[key] = String(value);
    });
    return new URLSearchParams(entries).toString();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Online applications</h1>
          <p className="mt-1 text-sm text-muted">
            {total} application{total === 1 ? "" : "s"} · private family information and documents, visible to authorised
            staff only.
          </p>
        </div>
        {can(user.role, "enquiries:export") ? (
          <Link href={`/admin/applications/export?${query({ page: "" })}`} className="admin-btn-outline">
            <Download className="h-4 w-4" /> Export CSV
          </Link>
        ) : null}
      </div>

      <form method="get" className="rounded-2xl border border-line bg-white p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="q" className="admin-label">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder="Reference, parent, phone, email or child's name"
                className="admin-input pl-9"
              />
            </div>
          </div>
          <div className="md:col-span-3">
            <label htmlFor="status" className="admin-label">
              Status
            </label>
            <select id="status" name="status" defaultValue={status} className="admin-select">
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {APPLICATION_STATUS_LABELS[item]}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="programme" className="admin-label">
              Programme
            </label>
            <select id="programme" name="programme" defaultValue={programme} className="admin-select">
              <option value="">All</option>
              {programmes.map((item) => (
                <option key={item.programmeOfInterest} value={item.programmeOfInterest}>
                  {item.programmeOfInterest}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end md:col-span-2">
            <button type="submit" className="admin-btn w-full">
              <Filter className="h-4 w-4" /> Apply
            </button>
          </div>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        {applications.length ? (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Child</th>
                  <th>Programme</th>
                  <th>Status</th>
                  <th>Docs</th>
                  <th>Received</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <p className="font-mono text-xs font-bold text-navy">{application.reference}</p>
                      <p className="text-[0.68rem] text-muted">{application.parentName}</p>
                      <p className="text-[0.68rem] text-muted">{application.phone}</p>
                    </td>
                    <td className="text-xs text-muted">{application.childName}</td>
                    <td className="max-w-[14rem] text-xs text-muted">{application.programmeOfInterest}</td>
                    <td>
                      <StatusBadge status={application.status} labels={APPLICATION_STATUS_LABELS} styles={APPLICATION_STATUS_STYLES} />
                    </td>
                    <td className="text-xs text-muted">{application._count.documents}</td>
                    <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(application.createdAt)}</td>
                    <td>
                      <Link
                        href={`/admin/applications/${application.id}`}
                        className="text-xs font-bold text-navy hover:text-gold-600"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-lg font-bold text-navy">No applications match</p>
            <p className="mt-1 text-sm text-muted">
              Try clearing the filters. Applications submitted through the public form appear here automatically.
            </p>
          </div>
        )}
      </div>

      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Application pagination">
          <p className="text-xs text-muted">
            Page {page} of {pages}
          </p>
          <div className="flex gap-2">
            {page > 1 ? (
              <Link href={`/admin/applications?${query({ page: page - 1 })}`} className="admin-btn-outline !py-1.5 text-xs">
                Previous
              </Link>
            ) : null}
            {page < pages ? (
              <Link href={`/admin/applications?${query({ page: page + 1 })}`} className="admin-btn-outline !py-1.5 text-xs">
                Next
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
