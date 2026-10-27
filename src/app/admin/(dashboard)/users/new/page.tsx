import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { UserForm } from "@/components/admin/UserForm";

export const dynamic = "force-dynamic";

export default async function NewUserPage() {
  await requireCapability("users:manage");

  return (
    <div className="space-y-5">
      <div>
        <Link href="/admin/users" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All staff accounts
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-navy">New staff account</h1>
        <p className="mt-1 text-sm text-muted">
          Give each staff member their own account so actions can be attributed in the audit log.
        </p>
      </div>
      <UserForm />
    </div>
  );
}
