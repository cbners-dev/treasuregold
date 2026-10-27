import Image from "next/image";
import { ChevronDown, EyeOff } from "lucide-react";
import { ActionForm } from "@/components/admin/ActionForm";
import { ActionButton } from "@/components/admin/ActionButton";
import {
  createSectionItem,
  deleteSectionItem,
  moveSectionItem,
  savePageSection,
  updateSectionItem,
} from "@/app/actions/admin-content";
import { ICON_NAMES } from "@/components/ui/Icon";

export const SECTION_LABELS: Record<string, string> = {
  hero: "Hero banner",
  promises: "Trust promises",
  welcome: "Welcome / about preview",
  programmes: "Programme introduction",
  why: "Why parents choose us",
  motto: "Motto feature",
  gallery: "Gallery preview",
  news: "News preview",
  cta: "Admissions call to action",
  overview: "School overview",
  vision: "Vision",
  mission: "Mission",
  values: "Core values",
  approach: "Teaching approach",
  intro: "Introduction",
  how: "How to enquire",
  stages: "Stages available",
  faq: "Frequently asked questions",
  body: "Policy body",
};

type Item = {
  id: string;
  label: string;
  description: string | null;
  icon: string | null;
  displayOrder: number;
  visible: boolean;
};

type Section = {
  id: string;
  sectionKey: string;
  eyebrow: string | null;
  heading: string | null;
  subheading: string | null;
  body: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  buttonLabel: string | null;
  buttonUrl: string | null;
  secondaryLabel: string | null;
  secondaryUrl: string | null;
  displayOrder: number;
  visible: boolean;
  items: Item[];
};

export function SectionEditor({
  section,
  pageId,
  pageSlug,
}: {
  section: Section;
  pageId: string;
  pageSlug: string;
}) {
  const label = SECTION_LABELS[section.sectionKey] ?? section.sectionKey;

  return (
    <details className="group rounded-2xl border border-line bg-white shadow-soft" open={section.sectionKey === "hero"}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 marker:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream text-[0.65rem] font-bold text-gold-600">
            {String(section.displayOrder).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold text-navy">{label}</p>
            <p className="truncate text-[0.68rem] text-muted">
              {section.heading ?? "No heading yet"} {section.items.length ? `· ${section.items.length} item(s)` : ""}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!section.visible ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[0.6rem] font-bold uppercase tracking-wide text-slate-600">
              <EyeOff className="h-3 w-3" /> Hidden
            </span>
          ) : null}
          <ChevronDown className="h-4 w-4 text-muted transition group-open:rotate-180" />
        </div>
      </summary>

      <div className="border-t border-line px-5 py-5">
        <ActionForm action={savePageSection} submitLabel="Save section" className="space-y-4">
          <input type="hidden" name="pageId" value={pageId} />
          <input type="hidden" name="sectionKey" value={section.sectionKey} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Eyebrow" name="eyebrow" defaultValue={section.eyebrow} hint="Small label above the heading" />
            <Field label="Heading" name="heading" defaultValue={section.heading} />
            <div className="sm:col-span-2">
              <Field label="Subheading / lead paragraph" name="subheading" defaultValue={section.subheading} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`body-${section.id}`} className="admin-label">
                Body text
              </label>
              <textarea
                id={`body-${section.id}`}
                name="body"
                rows={5}
                defaultValue={section.body ?? ""}
                className="admin-textarea"
                placeholder="Leave a blank line between paragraphs. Use **bold** for emphasis and ## for a sub-heading."
              />
            </div>
            <div>
              <Field label="Button label" name="buttonLabel" defaultValue={section.buttonLabel} />
            </div>
            <div>
              <Field label="Button link" name="buttonUrl" defaultValue={section.buttonUrl} placeholder="/admissions" />
            </div>
            <div>
              <Field label="Secondary button label" name="secondaryLabel" defaultValue={section.secondaryLabel} />
            </div>
            <div>
              <Field label="Secondary button link" name="secondaryUrl" defaultValue={section.secondaryUrl} placeholder="/about" />
            </div>
            <div>
              <Field
                label="Image URL"
                name="imageUrl"
                defaultValue={section.imageUrl}
                placeholder="/images/students-group.jpg or /media/..."
              />
            </div>
            <div>
              <Field label="Image alt text" name="imageAlt" defaultValue={section.imageAlt} hint="Describe the photo" />
            </div>
            <div>
              <label htmlFor={`order-${section.id}`} className="admin-label">
                Display order
              </label>
              <input
                id={`order-${section.id}`}
                name="displayOrder"
                type="number"
                min={0}
                defaultValue={section.displayOrder}
                className="admin-input"
              />
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm font-semibold text-navy">
              <input
                type="checkbox"
                name="visible"
                defaultChecked={section.visible}
                className="h-4 w-4 rounded border-line accent-[#D6A51D]"
              />
              Show this section on the website
            </label>
          </div>

          {section.imageUrl ? (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-cream-50 p-3">
              <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-navy">
                <Image src={section.imageUrl} alt="" fill sizes="80px" className="object-cover" />
              </span>
              <p className="min-w-0 break-all text-[0.68rem] text-muted">{section.imageUrl}</p>
            </div>
          ) : null}
        </ActionForm>

        <div className="mt-6 border-t border-line pt-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-navy">Section items</h3>
              <p className="text-[0.68rem] text-muted">
                Repeating rows such as values, promises, steps or FAQs. Leave empty for sections that do not use items.
              </p>
            </div>
            <span className="rounded-full bg-cream px-2.5 py-1 text-[0.65rem] font-bold text-navy">
              {section.items.length}
            </span>
          </div>

          <ul className="mt-3 space-y-2">
            {section.items.map((item) => (
              <li key={item.id} className="rounded-xl border border-line bg-cream-50">
                <details className="group/item">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 marker:hidden">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-navy">
                        {item.label} {!item.visible ? <span className="text-[0.6rem] font-bold uppercase text-muted">(hidden)</span> : null}
                      </p>
                      <p className="truncate text-[0.65rem] text-muted">{item.description ?? "No description"}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <ActionButton action={moveSectionItem} id={item.id} fields={{ direction: "up" }} label="↑" tone="neutral" title="Move up" />
                      <ActionButton action={moveSectionItem} id={item.id} fields={{ direction: "down" }} label="↓" tone="neutral" title="Move down" />
                      <ActionButton
                        action={deleteSectionItem}
                        id={item.id}
                        label="Delete"
                        confirmMessage={`Delete "${item.label}"? This cannot be undone.`}
                      />
                    </div>
                  </summary>

                  <div className="border-t border-line px-4 py-4">
                    <ActionForm action={updateSectionItem} submitLabel="Save item" className="space-y-3">
                      <input type="hidden" name="id" value={item.id} />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Label" name="label" defaultValue={item.label} />
                        <div>
                          <label htmlFor={`icon-${item.id}`} className="admin-label">
                            Icon
                          </label>
                          <select id={`icon-${item.id}`} name="icon" defaultValue={item.icon ?? ""} className="admin-select">
                            <option value="">No icon</option>
                            {ICON_NAMES.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor={`desc-${item.id}`} className="admin-label">
                            Description
                          </label>
                          <textarea
                            id={`desc-${item.id}`}
                            name="description"
                            rows={2}
                            defaultValue={item.description ?? ""}
                            className="admin-textarea"
                          />
                        </div>
                        <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                          <input
                            type="checkbox"
                            name="visible"
                            defaultChecked={item.visible}
                            className="h-4 w-4 rounded border-line accent-[#D6A51D]"
                          />
                          Show this item
                        </label>
                      </div>
                    </ActionForm>
                  </div>
                </details>
              </li>
            ))}
            {!section.items.length ? (
              <li className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs text-muted">
                No items yet.
              </li>
            ) : null}
          </ul>

          <details className="mt-3 rounded-xl border border-dashed border-line bg-white">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold text-navy marker:hidden">
              + Add an item
            </summary>
            <div className="border-t border-line px-4 py-4">
              <ActionForm action={createSectionItem} submitLabel="Add item" className="space-y-3">
                <input type="hidden" name="sectionId" value={section.id} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Label" name="label" placeholder="e.g. Caring Teachers" />
                  <div>
                    <label htmlFor={`new-icon-${section.id}`} className="admin-label">
                      Icon
                    </label>
                    <select id={`new-icon-${section.id}`} name="icon" className="admin-select" defaultValue="check">
                      {ICON_NAMES.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor={`new-desc-${section.id}`} className="admin-label">
                      Description (optional)
                    </label>
                    <textarea id={`new-desc-${section.id}`} name="description" rows={2} className="admin-textarea" />
                  </div>
                </div>
              </ActionForm>
            </div>
          </details>
        </div>

        <p className="mt-4 text-[0.65rem] text-muted">
          Editing the {label.toLowerCase()} section on <span className="font-semibold text-navy">/{pageSlug === "home" ? "" : pageSlug}</span>
        </p>
      </div>
    </details>
  );
}

function Field({
  label,
  name,
  defaultValue,
  placeholder,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  placeholder?: string;
  hint?: string;
}) {
  const id = `${name}-${Math.random().toString(36).slice(2, 7)}`;
  return (
    <div>
      <label htmlFor={id} className="admin-label">
        {label} {hint ? <span className="font-normal normal-case tracking-normal text-muted">— {hint}</span> : null}
      </label>
      <input id={id} name={name} defaultValue={defaultValue ?? ""} placeholder={placeholder} className="admin-input" />
    </div>
  );
}
