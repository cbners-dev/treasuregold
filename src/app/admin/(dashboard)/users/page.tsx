import Link from "next/link";
import { ArrowUpRight, Plus, ShieldCheck, UserRound } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ActionButton } from "@/components/admin/ActionButton";
import { toggleUserActive } from "@/app/actions/admin-settings";
import { ROLE_LABELS, ROLES } from "@/lib/constants";
import { formatDateTime, initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const actor = await requireCapability("users:manage");
  const users = await prisma.user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy">Staff accounts</h1>
          <p className="mt-1 text-sm text-muted">
            Control who can sign in and what they can change. At least one active super admin must always remain.
          </p>
        </div>
        <Link href="/admin/users/new" className="admin-btn-gold">
          <Plus className="h-4 w-4" /> New staff account
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Staff member</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last sign-in</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-gold">
                        {initials(user.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 font-semibold text-navy">
                          <span className="truncate">{user.name}</span>
                          {user.id === actor.id ? (
                            <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-wide text-gold-600">
                              You
                            </span>
                          ) : null}
                          {user.role === ROLES.SUPER_ADMIN ? <ShieldCheck className="h-3.5 w-3.5 text-gold-600" /> : null}
                        </p>
                        <p className="truncate text-[0.68rem] text-muted">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="text-xs text-muted">{ROLE_LABELS[user.role] ?? user.role}</td>
                  <td>
                    <span className={`badge ${user.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                      {user.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap text-xs text-muted">{user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"}</td>
                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/users/${user.id}`} className="admin-btn-outline !px-2.5 !py-1.5 text-xs">
                        Edit <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      {user.id !== actor.id ? (
                        <ActionButton
                          action={toggleUserActive}
                          id={user.id}
                          label={user.active ? "Deactivate" : "Reactivate"}
                          tone={user.active ? "danger" : "success"}
                          confirmMessage={
                            user.active
                              ? `Deactivate ${user.name}? They will be signed out on their next request.`
                              : `Reactivate ${user.name}?`
                          }
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {Object.values(ROLES).map((role) => (
          <div key={role} className="rounded-2xl border border-line bg-white p-4 shadow-soft">
            <p className="flex items-center gap-2 text-sm font-bold text-navy">
              <UserRound className="h-4 w-4 text-gold-600" /> {ROLE_LABELS[role]}
            </p>
            <p className="mt-2 text-[0.68rem] leading-5 text-muted">
              {role === ROLES.SUPER_ADMIN
                ? "All content, settings, staff accounts, media and audit history."
                : role === ROLES.EDITOR
                  ? "Website content, programmes, news, gallery, media and announcements; can view enquiries and messages."
                  : "Admission enquiries only — view, update, add notes and export."}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
