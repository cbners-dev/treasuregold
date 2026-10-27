import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { requireCapability } from "@/lib/auth";
import { can, CONTACT_STATUS_LABELS, CONTACT_STATUSES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDateTime, telHref, whatsappHref } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateContactMessage } from "@/app/actions/admin-ops";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; status?: string }>;

const STATUS_STYLES: Record<string, string> = {
  NEW: "bg-gold-100 text-gold-600",
  READ: "bg-blue-50 text-blue-700",
  REPLIED: "bg-emerald-50 text-emerald-700",
  ARCHIVED: "bg-slate-100 text-slate-700",
  SPAM: "bg-rose-50 text-rose-700",
};

export default async function MessagesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireCapability("content:read");
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const status = params.status && CONTACT_STATUSES.includes(params.status as never) ? params.status : "";

  const messages = await prisma.contactMessage.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
              { subject: { contains: q } },
              { message: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy">Website messages</h1>
        <p className="mt-1 text-sm text-muted">
          General messages sent through the contact form. Admission enquiries live in their own section.
        </p>
      </div>

      <form method="get" className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft sm:grid-cols-12">
        <div className="sm:col-span-8">
          <label htmlFor="q" className="admin-label">
            Search messages
          </label>
          <input id="q" name="q" defaultValue={q} className="admin-input" placeholder="Name, email, phone or text" />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="status" className="admin-label">
            Status
          </label>
          <select id="status" name="status" defaultValue={status} className="admin-select">
            <option value="">All</option>
            {CONTACT_STATUSES.map((item) => (
              <option key={item} value={item}>
                {CONTACT_STATUS_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end sm:col-span-1">
          <button type="submit" className="admin-btn w-full">
            Go
          </button>
        </div>
      </form>

      {messages.length ? (
        <div className="space-y-3">
          {messages.map((message) => (
            <article key={message.id} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-bold text-navy">{message.subject ?? "General message"}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {message.name} · {formatDateTime(message.createdAt)}
                  </p>
                </div>
                <StatusBadge status={message.status} labels={CONTACT_STATUS_LABELS} styles={STATUS_STYLES} />
              </div>

              <p className="mt-3 whitespace-pre-line rounded-xl bg-cream-50 p-4 text-sm leading-7 text-ink">
                {message.message}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {message.phone ? (
                  <>
                    <a href={telHref(message.phone)} className="admin-btn-outline !py-1.5 text-xs">
                      <Phone className="h-3.5 w-3.5" /> {message.phone}
                    </a>
                    <a
                      href={whatsappHref(message.phone, `Hello ${message.name}, this is Treasure-Gold Academy replying to your website message.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-btn-outline !py-1.5 text-xs"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  </>
                ) : null}
                {message.email ? (
                  <a href={`mailto:${message.email}`} className="admin-btn-outline !py-1.5 text-xs">
                    <Mail className="h-3.5 w-3.5" /> {message.email}
                  </a>
                ) : null}
              </div>

              {can(user.role, "content:write") ? (
                <div className="mt-4 border-t border-line pt-4">
                  <ActionForm action={updateContactMessage} submitLabel="Update status" className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="id" value={message.id} />
                    <div className="min-w-40">
                      <label htmlFor={`status-${message.id}`} className="admin-label">
                        Status
                      </label>
                      <select id={`status-${message.id}`} name="status" defaultValue={message.status} className="admin-select">
                        {CONTACT_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {CONTACT_STATUS_LABELS[item]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </ActionForm>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <p className="font-display text-lg font-bold text-navy">No messages yet</p>
          <p className="mt-1 text-sm text-muted">
            Messages from the <Link href="/contact" className="font-semibold text-navy underline decoration-gold/60 underline-offset-4">contact page</Link> appear here.
          </p>
        </div>
      )}
    </div>
  );
}
