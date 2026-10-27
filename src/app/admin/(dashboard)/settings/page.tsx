import { requireCapability } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireCapability("settings:write");
  const settings = await getSettings();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">School settings</h1>
        <p className="mt-1 text-sm text-muted">
          These details feed the header, footer, contact page and default search metadata. Changes go live immediately.
        </p>
        <p className="mt-1 text-[0.68rem] text-muted">Last saved {formatDateTime(settings.updatedAt)}</p>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
        <p className="font-bold">Keep public information accurate</p>
        <p className="mt-1">
          Only publish contact details, opening hours, social accounts and map locations the school has confirmed. Leaving a
          field blank is better than guessing — the website hides empty optional fields automatically.
        </p>
      </div>

      <SettingsForm settings={settings} />
    </div>
  );
}
