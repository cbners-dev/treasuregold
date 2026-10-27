import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [user, settings] = await Promise.all([requireUser(), getSettings()]);

  return (
    <AdminShell user={{ name: user.name, email: user.email, role: user.role }} logoUrl={settings.logoUrl}>
      {children}
    </AdminShell>
  );
}
