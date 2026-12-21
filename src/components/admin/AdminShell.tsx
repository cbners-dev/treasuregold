"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Newspaper,
  ScrollText,
  Settings,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { can, ROLE_LABELS, type Capability } from "@/lib/constants";
import { cn, initials } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; capability?: Capability; exact?: boolean; external?: boolean };
type NavGroup = { label: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/enquiries", label: "Admission enquiries", icon: Inbox, capability: "enquiries:read" },
      { href: "/admin/applications", label: "Online applications", icon: ClipboardList, capability: "enquiries:read" },
      { href: "/admin/messages", label: "Messages", icon: Mail, capability: "content:read" },
      { href: "/portal/login", label: "School portal", icon: ExternalLink, external: true },
    ],
  },
  {
    label: "Website content",
    items: [
      { href: "/admin/pages", label: "Page content", icon: FileText, capability: "content:read" },
      { href: "/admin/programmes", label: "Programmes", icon: GraduationCap, capability: "programmes:write" },
      { href: "/admin/news", label: "News & updates", icon: Newspaper, capability: "news:write" },
      { href: "/admin/events", label: "Events & calendar", icon: CalendarDays, capability: "content:write" },
      { href: "/admin/gallery", label: "Gallery", icon: Images, capability: "gallery:write" },
      { href: "/admin/media", label: "Media library", icon: ImageIcon, capability: "media:write" },
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone, capability: "announcements:write" },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/settings", label: "School settings", icon: Settings, capability: "settings:write" },
      { href: "/admin/users", label: "Staff accounts", icon: Users, capability: "users:manage" },
      { href: "/admin/audit", label: "Audit log", icon: ScrollText, capability: "audit:read" },
    ],
  },
];

const TITLES: Record<string, string> = {
  admin: "Dashboard",
  enquiries: "Admission enquiries",
  applications: "Online applications",
  messages: "Messages",
  pages: "Page content",
  programmes: "Programmes",
  news: "News & updates",
  events: "Events & calendar",
  gallery: "Gallery",
  media: "Media library",
  announcements: "Announcements",
  settings: "School settings",
  users: "Staff accounts",
  audit: "Audit log",
};

export function AdminShell({
  user,
  logoUrl,
  children,
}: {
  user: { name: string; email: string; role: string };
  logoUrl: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const groups = NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.capability || can(user.role, item.capability)),
  })).filter((group) => group.items.length > 0);

  const segment = pathname.split("/").filter(Boolean)[1] ?? "admin";
  const pageTitle = TITLES[segment] ?? "Admin";

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-gold/40 bg-cream p-0.5">
          <Image src={logoUrl} alt="" fill sizes="40px" className="object-contain" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-base font-bold leading-tight">Treasure-Gold</p>
          <p className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-gold">Admin dashboard</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="mb-1.5 px-3 text-[0.58rem] font-bold uppercase tracking-[0.18em] text-white/35">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-white/70 transition hover:bg-white/10 hover:text-white"
                      >
                        <item.icon className="h-4 w-4 shrink-0 text-gold/80" />
                        <span className="flex-1">{item.label}</span>
                        <ExternalLink className="h-3.5 w-3.5 text-white/35" />
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold transition",
                          active
                            ? "bg-gold text-navy shadow-sm"
                            : "text-white/70 hover:bg-white/10 hover:text-white"
                        )}
                        aria-current={active ? "page" : undefined}
                      >
                        <item.icon className={cn("h-4 w-4 shrink-0", active ? "text-navy" : "text-gold/80")} />
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg px-2 py-2 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          View public website <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          />
          <div className="absolute inset-y-0 left-0 w-72 shadow-2xl">{sidebar}</div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy shadow-lg"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line text-navy lg:hidden"
                aria-label="Open admin menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold leading-tight text-navy">{pageTitle}</p>
                <p className="hidden truncate text-[0.65rem] text-muted sm:block">Treasure-Gold Academy administration</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-navy transition hover:bg-cream sm:inline-flex"
              >
                View site <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <div className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-bold text-gold">
                  {initials(user.name)}
                </span>
                <span className="hidden leading-tight sm:block">
                  <span className="block max-w-[9rem] truncate text-xs font-bold text-navy">{user.name}</span>
                  <span className="block text-[0.6rem] font-semibold uppercase tracking-wider text-muted">
                    {ROLE_LABELS[user.role] ?? user.role}
                  </span>
                </span>
              </div>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-muted transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
