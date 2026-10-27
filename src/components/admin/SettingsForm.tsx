import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveSettings } from "@/app/actions/admin-settings";
import type { SiteSettings } from "@/lib/content";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  return (
    <ActionForm
      action={saveSettings}
      submitLabel="Save school settings"
      className="space-y-6"
    >
      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-bold text-navy">School identity</h2>
        <p className="mt-1 text-xs text-muted">Shown in the header, footer, page titles and search results.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="schoolName" className="admin-label">
              School name *
            </label>
            <input id="schoolName" name="schoolName" defaultValue={settings.schoolName} required className="admin-input" />
          </div>
          <div>
            <label htmlFor="motto" className="admin-label">
              Motto *
            </label>
            <input id="motto" name="motto" defaultValue={settings.motto} required className="admin-input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="address" className="admin-label">
              Address *
            </label>
            <input id="address" name="address" defaultValue={settings.address} required className="admin-input" />
          </div>
          <div>
            <label htmlFor="logoUrl" className="admin-label">
              Logo / crest URL
            </label>
            <input id="logoUrl" name="logoUrl" defaultValue={settings.logoUrl} className="admin-input" placeholder="/images/crest.png" />
            <p className="mt-1 text-[0.65rem] leading-5 text-muted">
              The current crest is a temporary low-resolution scan. Upload an official high-resolution crest in the{" "}
              <Link href="/admin/media" className="font-semibold text-navy underline decoration-gold/60 underline-offset-2">
                media library
              </Link>{" "}
              and paste its URL here when available.
            </p>
          </div>
          <div>
            <label htmlFor="faviconUrl" className="admin-label">
              Favicon URL
            </label>
            <input id="faviconUrl" name="faviconUrl" defaultValue={settings.faviconUrl ?? ""} className="admin-input" placeholder="/images/crest.png" />
            <p className="mt-1 text-[0.65rem] text-muted">Optional. Leave blank to use the site default.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-bold text-navy">Contact details</h2>
        <p className="mt-1 text-xs text-muted">
          Used on the contact page, admissions page, footer and every call/WhatsApp button. Use Nigerian mobile numbers.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="phonePrimary" className="admin-label">
              Primary phone *
            </label>
            <input id="phonePrimary" name="phonePrimary" defaultValue={settings.phonePrimary} required className="admin-input" />
          </div>
          <div>
            <label htmlFor="phoneSecondary" className="admin-label">
              Secondary phone
            </label>
            <input id="phoneSecondary" name="phoneSecondary" defaultValue={settings.phoneSecondary} className="admin-input" />
          </div>
          <div>
            <label htmlFor="whatsappNumber" className="admin-label">
              WhatsApp number *
            </label>
            <input id="whatsappNumber" name="whatsappNumber" defaultValue={settings.whatsappNumber} required className="admin-input" />
            <p className="mt-1 text-[0.65rem] text-muted">Used to build wa.me links. Enter the number in local or +234 form.</p>
          </div>
          <div>
            <label htmlFor="officialEmail" className="admin-label">
              Official email
            </label>
            <input
              id="officialEmail"
              name="officialEmail"
              type="email"
              defaultValue={settings.officialEmail ?? ""}
              className="admin-input"
              placeholder="Only add an email the school actually monitors"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="openingHours" className="admin-label">
              Opening hours
            </label>
            <textarea
              id="openingHours"
              name="openingHours"
              rows={3}
              defaultValue={settings.openingHours ?? ""}
              className="admin-textarea"
              placeholder={"e.g. Monday – Friday, 8:00am – 3:00pm\nLeave blank if not confirmed."}
            />
            <p className="mt-1 text-[0.65rem] text-muted">
              Leave blank unless the school has confirmed its current office hours. The contact page will ask visitors to
              call instead.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-bold text-navy">Map &amp; social links</h2>
        <p className="mt-1 text-xs text-muted">Optional. Empty fields are simply hidden on the public site.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="mapEmbedUrl" className="admin-label">
              Google Maps embed URL
            </label>
            <input
              id="mapEmbedUrl"
              name="mapEmbedUrl"
              defaultValue={settings.mapEmbedUrl ?? ""}
              className="admin-input"
              placeholder="https://www.google.com/maps/embed?pb=…"
            />
            <p className="mt-1 text-[0.65rem] text-muted">
              Only https:// URLs are embedded. In Google Maps choose Share → Embed a map and copy the src value.
            </p>
          </div>
          <div>
            <label htmlFor="facebookUrl" className="admin-label">
              Facebook page
            </label>
            <input id="facebookUrl" name="facebookUrl" defaultValue={settings.facebookUrl ?? ""} className="admin-input" />
          </div>
          <div>
            <label htmlFor="instagramUrl" className="admin-label">
              Instagram profile
            </label>
            <input id="instagramUrl" name="instagramUrl" defaultValue={settings.instagramUrl ?? ""} className="admin-input" />
          </div>
          <div>
            <label htmlFor="xUrl" className="admin-label">
              X (Twitter) profile
            </label>
            <input id="xUrl" name="xUrl" defaultValue={settings.xUrl ?? ""} className="admin-input" />
          </div>
          <div>
            <label htmlFor="youtubeUrl" className="admin-label">
              YouTube channel
            </label>
            <input id="youtubeUrl" name="youtubeUrl" defaultValue={settings.youtubeUrl ?? ""} className="admin-input" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <h2 className="font-display text-lg font-bold text-navy">Default search engine settings</h2>
        <p className="mt-1 text-xs text-muted">Used when a page or article does not define its own title and description.</p>
        <div className="mt-4 grid gap-4">
          <div>
            <label htmlFor="defaultSeoTitle" className="admin-label">
              Default SEO title *
            </label>
            <input id="defaultSeoTitle" name="defaultSeoTitle" defaultValue={settings.defaultSeoTitle} required maxLength={200} className="admin-input" />
          </div>
          <div>
            <label htmlFor="defaultSeoDescription" className="admin-label">
              Default meta description *
            </label>
            <textarea
              id="defaultSeoDescription"
              name="defaultSeoDescription"
              rows={3}
              defaultValue={settings.defaultSeoDescription}
              required
              maxLength={400}
              className="admin-textarea"
            />
            <p className="mt-1 text-[0.65rem] text-muted">Aim for 120–160 characters for search results.</p>
          </div>
        </div>
      </section>
    </ActionForm>
  );
}
