import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Mail, MessageCircle, Phone, ShieldCheck, UserRound } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { ENQUIRY_STATUS_LABELS, ENQUIRY_STATUSES, ENQUIRY_STATUS_STYLES, PREFERRED_CONTACT_LABELS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDateTime, telHref, whatsappHref } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionForm } from "@/components/admin/ActionForm";
import { ActionButton } from "@/components/admin/ActionButton";
import { updateEnquiry } from "@/app/actions/admin-ops";
import { deleteEnquiryNote } from "@/app/actions/admin-ops";

export const dynamic = "force-dynamic";

export default async function EnquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCapability("enquiries:read");
  const { id } = await params;

  const [enquiry, staff] = await Promise.all([
    prisma.admissionEnquiry.findUnique({
      where: { id },
      include: {
        notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
        assignedTo: { select: { id: true, name: true } },
      },
    }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } }),
  ]);

  if (!enquiry) notFound();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/enquiries" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All enquiries
        </Link>
        <StatusBadge status={enquiry.status} labels={ENQUIRY_STATUS_LABELS} styles={ENQUIRY_STATUS_STYLES} />
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-600">Parent / guardian</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-navy">{enquiry.parentName}</h1>
                {enquiry.childName ? (
                  <p className="mt-1 text-sm text-muted">
                    Enquiring for <span className="font-semibold text-navy">{enquiry.childName}</span>
                  </p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="text-[0.62rem] font-bold uppercase tracking-wider text-muted">Received</p>
                <p className="text-xs font-semibold text-navy">{formatDateTime(enquiry.createdAt)}</p>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Detail icon={<Phone className="h-4 w-4" />} label="Phone">
                <a href={telHref(enquiry.phone)} className="font-semibold text-navy hover:text-gold-600">
                  {enquiry.phone}
                </a>
              </Detail>
              <Detail icon={<MessageCircle className="h-4 w-4" />} label="WhatsApp">
                <a
                  href={whatsappHref(
                    enquiry.phone,
                    `Hello ${enquiry.parentName}, this is Treasure-Gold Academy following up on your admission enquiry.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-navy hover:text-gold-600"
                >
                  Message this parent
                </a>
              </Detail>
              <Detail icon={<Mail className="h-4 w-4" />} label="Email">
                {enquiry.email ? (
                  <a href={`mailto:${enquiry.email}`} className="font-semibold text-navy hover:text-gold-600">
                    {enquiry.email}
                  </a>
                ) : (
                  <span className="text-muted">Not provided</span>
                )}
              </Detail>
              <Detail icon={<UserRound className="h-4 w-4" />} label="Preferred contact">
                <span className="font-semibold text-navy">
                  {PREFERRED_CONTACT_LABELS[enquiry.preferredContactMethod] ?? enquiry.preferredContactMethod}
                </span>
              </Detail>
              <Detail icon={<CalendarDays className="h-4 w-4" />} label="Programme of interest">
                <span className="font-semibold text-navy">{enquiry.programmeOfInterest}</span>
              </Detail>
              <Detail icon={<ShieldCheck className="h-4 w-4" />} label="Consent given">
                <span className="font-semibold text-navy">{formatDateTime(enquiry.consentAt)}</span>
              </Detail>
            </dl>

            {enquiry.message ? (
              <div className="mt-5 rounded-xl border border-line bg-cream-50 p-4">
                <p className="text-[0.62rem] font-bold uppercase tracking-wider text-muted">Message from parent</p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-ink">{enquiry.message}</p>
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <a href={telHref(enquiry.phone)} className="admin-btn">
                <Phone className="h-4 w-4" /> Call parent
              </a>
              <a
                href={whatsappHref(
                  enquiry.phone,
                  `Hello ${enquiry.parentName}, this is Treasure-Gold Academy following up on your admission enquiry.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn-outline"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
              {enquiry.email ? (
                <a href={`mailto:${enquiry.email}`} className="admin-btn-outline">
                  <Mail className="h-4 w-4" /> Email
                </a>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-navy">Internal notes</h2>
            <p className="mt-1 text-xs text-muted">Only staff can see these notes. They are never shown publicly.</p>
            <ul className="mt-4 space-y-3">
              {enquiry.notes.map((note) => (
                <li key={note.id} className="rounded-xl border border-line bg-cream-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[0.68rem] font-bold uppercase tracking-wider text-muted">
                      {note.author.name} · {formatDateTime(note.createdAt)}
                    </p>
                    {note.authorId === user.id ? (
                      <ActionButton
                        action={deleteEnquiryNote}
                        id={note.id}
                        label="Delete"
                        confirmMessage="Delete this note?"
                      />
                    ) : null}
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-ink">{note.note}</p>
                </li>
              ))}
              {!enquiry.notes.length ? <li className="text-sm text-muted">No notes yet.</li> : null}
            </ul>
          </section>
        </div>

        <aside className="xl:col-span-5">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-navy">Update enquiry</h2>
            <p className="mt-1 text-xs text-muted">
              Record progress so colleagues know what has been done. Status changes are audited.
            </p>
            <div className="mt-4">
              <ActionForm action={updateEnquiry} submitLabel="Save update" className="space-y-4">
                <input type="hidden" name="id" value={enquiry.id} />
                <div>
                  <label htmlFor="status" className="admin-label">
                    Status
                  </label>
                  <select id="status" name="status" defaultValue={enquiry.status} className="admin-select">
                    {ENQUIRY_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {ENQUIRY_STATUS_LABELS[item]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="assignedToId" className="admin-label">
                    Assigned to
                  </label>
                  <select id="assignedToId" name="assignedToId" defaultValue={enquiry.assignedToId ?? ""} className="admin-select">
                    <option value="">Unassigned</option>
                    {staff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="note" className="admin-label">
                    Add an internal note (optional)
                  </label>
                  <textarea
                    id="note"
                    name="note"
                    rows={4}
                    className="admin-textarea"
                    placeholder="e.g. Called parent; will visit on Thursday."
                  />
                </div>
              </ActionForm>
            </div>
          </section>

          <section className="mt-5 rounded-2xl border border-line bg-cream-50 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-navy">
              <ShieldCheck className="h-4 w-4 text-gold-600" /> Data handling reminder
            </p>
            <p className="mt-2 text-xs leading-6 text-muted">
              This enquiry contains personal information. Use it only to respond to this family, do not forward it, and do
              not store it outside the school&apos;s systems. Families may ask the school to delete their enquiry.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cream text-gold-600">
        {icon}
      </span>
      <div>
        <dt className="text-[0.62rem] font-bold uppercase tracking-wider text-muted">{label}</dt>
        <dd className="mt-0.5 text-sm">{children}</dd>
      </div>
    </div>
  );
}
