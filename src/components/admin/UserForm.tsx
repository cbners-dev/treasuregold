import { ActionForm } from "@/components/admin/ActionForm";
import { saveUser } from "@/app/actions/admin-settings";
import { ROLE_LABELS, ROLES } from "@/lib/constants";
import type { User } from "@prisma/client";

const ROLE_HELP: Record<string, string> = {
  SUPER_ADMIN: "Full access, including school settings, staff accounts, media and the audit log.",
  EDITOR: "Can edit pages, programmes, news, gallery, media and announcements. Can view enquiries and messages.",
  ADMISSIONS_STAFF: "Can view, update and export admission enquiries only.",
};

export function UserForm({ user, isSelf = false }: { user?: User; isSelf?: boolean }) {
  return (
    <ActionForm
      action={saveUser}
      submitLabel={user ? "Save staff account" : "Create staff account"}
      className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6"
    >
      {user ? <input type="hidden" name="id" value={user.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="admin-label">
            Full name *
          </label>
          <input id="name" name="name" defaultValue={user?.name} required maxLength={120} className="admin-input" />
        </div>
        <div>
          <label htmlFor="email" className="admin-label">
            Email address *
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={user?.email}
            required
            maxLength={160}
            className="admin-input"
            autoComplete="off"
          />
          <p className="mt-1 text-[0.65rem] text-muted">Used to sign in to the admin dashboard.</p>
        </div>
      </div>

      <div>
        <label htmlFor="role" className="admin-label">
          Role *
        </label>
        <select id="role" name="role" defaultValue={user?.role ?? ROLES.EDITOR} className="admin-select" disabled={isSelf}>
          {Object.values(ROLES).map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </select>
        {isSelf ? <input type="hidden" name="role" value={user?.role ?? ROLES.SUPER_ADMIN} /> : null}
        <p className="mt-1 text-[0.68rem] text-muted">
          {ROLE_HELP[user?.role ?? ROLES.EDITOR]}
        </p>
        {isSelf ? (
          <p className="mt-1 text-[0.65rem] font-semibold text-amber-700">
            You cannot change your own role or deactivate your own account.
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="password" className="admin-label">
          {user ? "New password (leave blank to keep current)" : "Password *"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          minLength={10}
          maxLength={200}
          required={!user}
          className="admin-input"
          autoComplete="new-password"
          placeholder={user ? "At least 10 characters" : "At least 10 characters"}
        />
        <p className="mt-1 text-[0.65rem] text-muted">
          Share the initial password with the staff member through a secure channel and ask them to change it.
        </p>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-line bg-cream-50 p-4">
        <input
          type="checkbox"
          name="active"
          defaultChecked={user?.active ?? true}
          disabled={isSelf}
          className="mt-0.5 h-4 w-4 rounded border-line"
        />
        <span>
          <span className="block text-sm font-bold text-navy">Account is active</span>
          <span className="mt-0.5 block text-[0.68rem] leading-5 text-muted">
            Inactive accounts cannot sign in. Their previous content and audit history are preserved.
          </span>
        </span>
      </label>
      {isSelf ? <input type="hidden" name="active" value="on" /> : null}
    </ActionForm>
  );
}
