import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { requireCapability } from "@/lib/auth";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_STYLES,
  APPLICATION_STATUSES,
  CHILD_GENDER_LABELS,
  PREFERRED_CONTACT_LABELS,
  can,
} from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime, humanFileSize, telHref, whatsappHref } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionForm } from "@/components/admin/ActionForm";
import { ActionButton } from "@/components/admin/ActionButton";
import {
  deleteApplication,
  deleteApplicationDocument,
  deleteApplicationNote,
  updateApplication,
} from "@/app/actions/admin-applications";

export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireCapability("enquiries:read");
  const { id } = await params;

  const [application, staff] = await Promise.all([
    prisma.admissionApplication.findUnique({
      where: { id },
      include: {
        documents: { orderBy: { createdAt: "asc" } },
        notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
        assignedTo: { select: { id: true, name: true } },
      },
    }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } }),
  ]);

  if (!application) notFound();

  const followUpMessage = `Hello ${application.parentName}, this is Treasure-Gold Academy regarding application ${application.reference}.`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/applications" className="link-arrow">
          <ArrowLeft className="h-4 w-4" /> All applications
        </Link>
        <StatusBadge status={application.status} labels={APPLICATION_STATUS_LABELS} styles={APPLICATION_STATUS_STYLES} />
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-7">
          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-gold-600">Application</p>
                <h1 className="mt-1 font-mono text-xl font-bold text-navy sm:text-2xl">{application.reference}</h1>
                <p className="mt-1 text-sm text-muted">
                  For <span className="font-semibold text-navy">{application.childName}</span> ·{" "}
                  {application.programmeOfInterest}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[0.62rem] font-bold uppercase tracking-wider text-muted">Received</p>
                <p className="text-xs font-semibold text-navy">{formatDateTime(application.createdAt)}</p>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Detail icon={<UserRound className="h-4 w-4" />} label="Parent / guardian">
                <span className="font-semibold text-navy">{application.parentName}</span>
                <span className="block text-xs text-muted">{application.relationship}</span>
              </Detail>
              <Detail icon={<Phone className="h-4 w-4" />} label="Phone">
                <a href={telHref(application.phone)} className="font-semibold text-navy hover:text-gold-600">
                  {application.phone}
                </a>
              </Detail>
              <Detail icon={<MessageCircle className="h-4 w-4" />} label="WhatsApp">
                <a
                  href={whatsappHref(application.phone, followUpMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-navy hover:text-gold-600"
                >
                  Message this parent
                </a>
              </Detail>
              <Detail icon={<Mail className="h-4 w-4" />} label="Email">
                {application.email ? (
                  <a href={`mailto:${application.email}`} className="font-semibold text-navy hover:text-gold-600">
                    {application.email}
                  </a>
                ) : (
                  <span className="text-muted">Not provided</span>
                )}
              </Detail>
              <Detail icon={<CalendarDays className="h-4 w-4" />} label="Child's date of birth">
                <span className="font-semibold text-navy">{formatDate(application.childDateOfBirth)}</span>
              </Detail>
              <Detail icon={<UserRound className="h-4 w-4" />} label="Gender">
                <span className="font-semibold text-navy">
                  {application.childGender ? CHILD_GENDER_LABELS[application.childGender] ?? application.childGender : "Not provided"}
                </span>
              </Detail>
              <Detail icon={<CalendarDays className="h-4 w-4" />} label="Previous school">
                <span className="font-semibold text-navy">{application.previousSchool ?? "Not provided"}</span>
              </Detail>
              <Detail icon={<CalendarDays className="h-4 w-4" />} label="Current class">
                <span className="font-semibold text-navy">{application.currentClass ?? "Not provided"}</span>
              </Detail>
              <Detail icon={<UserRound className="h-4 w-4" />} label="Preferred contact">
                <span className="font-semibold text-navy">
                  {PREFERRED_CONTACT_LABELS[application.preferredContactMethod] ?? application.preferredContactMethod}
                </span>
              </Detail>
              <Detail icon={<ShieldCheck className="h-4 w-4" />} label="Consent given">
                <span className="font-semibold text-navy">{formatDateTime(application.consentAt)}</span>
              </Detail>
            </dl>

            {application.medicalNotes ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-[0.62rem] font-bold uppercase tracking-wider text-amber-700">
                  Medical notes / allergies
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-ink">{application.medicalNotes}</p>
              </div>
            ) : null}

            {application.additionalNotes ? (
              <div className="mt-5 rounded-xl border border-line bg-cream-50 p-4">
                <p className="text-[0.62rem] font-bold uppercase tracking-wider text-muted">Additional notes</p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-ink">{application.additionalNotes}</p>
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <a href={telHref(application.phone)} className="admin-btn">
                <Phone className="h-4 w-4" /> Call parent
              </a>
              <a
                href={whatsappHref(application.phone, followUpMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn-outline"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
              {application.email ? (
                <a href={`mailto:${application.email}`} className="admin-btn-outline">
                  <Mail className="h-4 w-4" /> Email
                </a>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-navy">Supporting documents</h2>
            <p className="mt-1 text-xs text-muted">
              Private uploads. Downloads are recorded in the audit log. Do not forward these files outside the school.
            </p>
            {application.documents.length ? (
              <ul className="mt-4 space-y-2.5">
                {application.documents.map((document) => (
                  <li
                    key={document.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-cream-50 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-gold-600">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy">{document.label}</p>
                        <p className="truncate text-[0.68rem] text-muted">
                          {document.originalFilename} · {humanFileSize(document.fileSize)} ·{" "}
                          {formatDateTime(document.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/admin/applications/${application.id}/documents/${document.id}`}
                        className="admin-btn-outline !px-2.5 !py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                      {can(user.role, "enquiries:write") ? (
                        <ActionButton
                          action={deleteApplicationDocument}
                          id={document.id}
                          label="Delete"
                          confirmMessage={`Delete “${document.label}” permanently?`}
                        />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-line bg-cream-50 px-4 py-6 text-center text-sm text-muted">
                No documents were uploaded. You can request copies from the family by phone or WhatsApp.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-navy">Internal notes</h2>
            <p className="mt-1 text-xs text-muted">Only staff can see these notes. They are never shown publicly.</p>
            <ul className="mt-4 space-y-3">
              {application.notes.map((note) => (
                <li key={note.id} className="rounded-xl border border-line bg-cream-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[0.68rem] font-bold uppercase tracking-wider text-muted">
                      {note.author.name} · {formatDateTime(note.createdAt)}
                    </p>
                    {note.authorId === user.id ? (
                      <ActionButton
                        action={deleteApplicationNote}
                        id={note.id}
                        label="Delete"
                        confirmMessage="Delete this note?"
                      />
                    ) : null}
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-7 text-ink">{note.note}</p>
                </li>
              ))}
              {!application.notes.length ? <li className="text-sm text-muted">No notes yet.</li> : null}
            </ul>
          </section>
        </div>

        <aside className="xl:col-span-5">
          {can(user.role, "enquiries:write") ? (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="font-display text-lg font-bold text-navy">Update application</h2>
            <p className="mt-1 text-xs text-muted">
              Move the family through the pipeline and record what has been done. Status changes are audited.
            </p>
            <div className="mt-4">
              <ActionForm action={updateApplication} submitLabel="Save update" className="space-y-4">
                <input type="hidden" name="id" value={application.id} />
                <div>
                  <label htmlFor="status" className="admin-label">
                    Status
                  </label>
                  <select id="status" name="status" defaultValue={application.status} className="admin-select">
                    {APPLICATION_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {APPLICATION_STATUS_LABELS[item]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="assignedToId" className="admin-label">
                    Assigned to
                  </label>
                  <select id="assignedToId" name="assignedToId" defaultValue={application.assignedToId ?? ""} className="admin-select">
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
                    placeholder="e.g. Documents verified; invited family for a visit on Thursday."
                  />
                </div>
              </ActionForm>
            </div>
          </section>
          ) : null}

          <section className="mt-5 rounded-2xl border border-line bg-cream-50 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-navy">
              <ShieldCheck className="h-4 w-4 text-gold-600" /> Data handling reminder
            </p>
            <p className="mt-2 text-xs leading-6 text-muted">
              This application contains a child&apos;s personal information and may include identity documents. Use it
              only to process this application, do not forward it, and do not store it outside the school&apos;s
              systems. Families may ask the school to correct or delete their details.
            </p>
          </section>

          {can(user.role, "applications:delete") ? (
            <section className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="text-sm font-bold text-red-800">Delete this application</p>
              <p className="mt-1 text-xs leading-6 text-red-700">
                Permanently deletes the application, its notes and all uploaded documents. Only do this when the school
                has approved the deletion (for example a family request or confirmed spam).
              </p>
              <div className="mt-3">
                <ActionButton
                  action={deleteApplication}
                  id={application.id}
                  label="Delete application"
                  confirmMessage={`Permanently delete application ${application.reference} and its documents?`}
                />
              </div>
            </section>
          ) : null}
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
