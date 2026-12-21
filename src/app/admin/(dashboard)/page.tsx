import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  FileText,
  GraduationCap,
  ImageIcon,
  Inbox,
  Megaphone,
  Newspaper,
  Sparkles,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { can, ENQUIRY_STATUS_LABELS, ENQUIRY_STATUS_STYLES } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/admin/StatusBadge";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const [{ denied }, user] = await Promise.all([searchParams, requireUser()]);

  const [newEnquiries, totalEnquiries, newApplications, totalApplications, publishedNews, galleryCount, programmeCount, upcomingEvents, recentEnquiries, recentAudit] =
    await Promise.all([
      prisma.admissionEnquiry.count({ where: { status: "NEW" } }),
      prisma.admissionEnquiry.count(),
      prisma.admissionApplication.count({ where: { status: "SUBMITTED" } }),
      prisma.admissionApplication.count(),
      prisma.newsPost.count({ where: { status: "PUBLISHED" } }),
      prisma.galleryImage.count({ where: { published: true } }),
      prisma.programme.count({ where: { status: "PUBLISHED" } }),
      prisma.event.count({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } } }),
      can(user.role, "enquiries:read")
        ? prisma.admissionEnquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5 })
        : Promise.resolve([]),
      can(user.role, "audit:read")
        ? prisma.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            include: { actor: { select: { name: true } } },
          })
        : Promise.resolve([]),
    ]);

  const stats = [
    {
      label: "New applications",
      value: newApplications,
      helper: `${totalApplications} total`,
      href: "/admin/applications?status=SUBMITTED",
      icon: ClipboardList,
      accent: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "New enquiries",
      value: newEnquiries,
      helper: `${totalEnquiries} total`,
      href: "/admin/enquiries?status=NEW",
      icon: Inbox,
      accent: "bg-gold text-navy",
    },
    {
      label: "Upcoming events",
      value: upcomingEvents,
      helper: "Published dates",
      href: "/admin/events",
      icon: CalendarDays,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Published updates",
      value: publishedNews,
      helper: "News & notices",
      href: "/admin/news",
      icon: Newspaper,
      accent: "bg-navy text-gold",
    },
    {
      label: "Gallery photos",
      value: galleryCount,
      helper: "Visible publicly",
      href: "/admin/gallery",
      icon: ImageIcon,
      accent: "bg-blue-50 text-blue-700",
    },
    {
      label: "Programmes",
      value: programmeCount,
      helper: "Published stages",
      href: "/admin/programmes",
      icon: GraduationCap,
      accent: "bg-cream text-gold-600",
    },
  ];

  const quickActions = [
    { label: "Edit home page", href: "/admin/pages/home", icon: FileText, capability: "content:write" as const },
    { label: "Publish an update", href: "/admin/news/new", icon: Newspaper, capability: "news:write" as const },
    { label: "Add an event", href: "/admin/events/new", icon: CalendarDays, capability: "content:write" as const },
    { label: "Add a gallery photo", href: "/admin/gallery/new", icon: ImageIcon, capability: "gallery:write" as const },
    { label: "Set an announcement", href: "/admin/announcements", icon: Megaphone, capability: "announcements:write" as const },
  ].filter((action) => can(user.role, action.capability));

  return (
    <div className="space-y-6">
      {denied ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800" role="alert">
          You do not have permission to open that area. Your role is {user.role.replace("_", " ").toLowerCase()}.
        </div>
      ) : null}

      <section className="relative overflow-hidden rounded-2xl bg-navy p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid-gold opacity-20" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-gold/15 blur-3xl" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">
            <Sparkles className="h-3.5 w-3.5" /> Welcome back
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            {user.name.split(" ")[0]}, here is what needs attention.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-7 text-white/60">
            Everything you change here is saved to the school database and appears on the public website immediately —
            no developer or redeploy needed.
          </p>
        </div>
      </section>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          School website statistics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="flex items-start justify-between">
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${stat.accent}`}>
                  <stat.icon className="h-5 w-5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted/40 transition group-hover:text-gold-600" />
              </div>
              <p className="mt-4 font-display text-3xl font-bold text-navy">{stat.value}</p>
              <p className="text-sm font-semibold text-navy/80">{stat.label}</p>
              <p className="mt-0.5 text-[0.68rem] text-muted">{stat.helper}</p>
            </Link>
          ))}
        </div>
      </section>

      {quickActions.length ? (
        <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
          <h2 className="font-display text-lg font-bold text-navy">Common tasks</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="flex items-center gap-3 rounded-xl border border-line bg-cream-50 px-4 py-3 text-sm font-semibold text-navy transition hover:border-gold hover:bg-gold-100"
              >
                <action.icon className="h-4 w-4 text-gold-600" />
                {action.label}
                <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">School portal</h2>
            <p className="mt-1 text-sm leading-7 text-muted">
              Open the Treasure-Gold school portal. The portal is a separate system with its own login and management.
            </p>
          </div>
          <a
            href="/portal/login"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-navy px-5 py-3 text-sm font-bold text-white transition hover:bg-navy-800"
          >
            Open school portal <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-12">
        {can(user.role, "enquiries:read") ? (
          <section className="rounded-2xl border border-line bg-white shadow-soft xl:col-span-7">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-lg font-bold text-navy">Recent admission enquiries</h2>
                <p className="text-xs text-muted">Private — visible to authorised staff only.</p>
              </div>
              <Link href="/admin/enquiries" className="admin-btn-outline !px-3 !py-1.5 text-xs">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {recentEnquiries.length ? (
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Parent</th>
                      <th>Programme</th>
                      <th>Status</th>
                      <th>Received</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {recentEnquiries.map((enquiry) => (
                      <tr key={enquiry.id}>
                        <td>
                          <p className="font-semibold text-navy">{enquiry.parentName}</p>
                          <p className="text-[0.7rem] text-muted">{enquiry.phone}</p>
                        </td>
                        <td className="max-w-[12rem] text-xs text-muted">{enquiry.programmeOfInterest}</td>
                        <td>
                          <StatusBadge
                            status={enquiry.status}
                            labels={ENQUIRY_STATUS_LABELS}
                            styles={ENQUIRY_STATUS_STYLES}
                          />
                        </td>
                        <td className="whitespace-nowrap text-xs text-muted">{formatDateTime(enquiry.createdAt)}</td>
                        <td>
                          <Link href={`/admin/enquiries/${enquiry.id}`} className="text-xs font-bold text-navy hover:text-gold-600">
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-10 text-center text-sm text-muted">
                No enquiries yet. New submissions from the admissions form will appear here.
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-2xl border border-line bg-white p-6 shadow-soft xl:col-span-7">
            <h2 className="font-display text-lg font-bold text-navy">Your access</h2>
            <p className="mt-2 text-sm leading-7 text-muted">
              Your account is set up for admissions work. Use the menu to review enquiries and add internal notes. Content
              management is handled by the school&apos;s content editors.
            </p>
            <Link href="/admin/enquiries" className="admin-btn mt-4">
              Open enquiries <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        )}

        {can(user.role, "audit:read") ? (
          <section className="rounded-2xl border border-line bg-white shadow-soft xl:col-span-5">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-lg font-bold text-navy">Recent activity</h2>
              <Link href="/admin/audit" className="text-xs font-bold text-navy hover:text-gold-600">
                Audit log
              </Link>
            </div>
            <ul className="divide-y divide-line/70">
              {recentAudit.map((entry) => (
                <li key={entry.id} className="px-5 py-3">
                  <p className="text-xs font-semibold text-navy">
                    {entry.action.replace(/[._]/g, " ")}
                  </p>
                  <p className="mt-0.5 text-[0.68rem] text-muted">
                    {entry.actor?.name ?? "Public website"} · {formatDateTime(entry.createdAt)}
                  </p>
                </li>
              ))}
              {!recentAudit.length ? <li className="px-5 py-8 text-center text-sm text-muted">No activity yet.</li> : null}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
