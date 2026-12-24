export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  EDITOR: "EDITOR",
  ADMISSIONS_STAFF: "ADMISSIONS_STAFF",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  EDITOR: "Content Editor",
  ADMISSIONS_STAFF: "Admissions Staff",
};

export type Capability =
  | "content:read"
  | "content:write"
  | "programmes:write"
  | "news:write"
  | "gallery:write"
  | "announcements:write"
  | "settings:write"
  | "enquiries:read"
  | "enquiries:write"
  | "enquiries:export"
  | "applications:delete"
  | "users:manage"
  | "audit:read"
  | "media:write";

const PERMISSIONS: Record<string, Capability[]> = {
  SUPER_ADMIN: [
    "content:read",
    "content:write",
    "programmes:write",
    "news:write",
    "gallery:write",
    "announcements:write",
    "settings:write",
    "enquiries:read",
    "enquiries:write",
    "enquiries:export",
    "applications:delete",
    "users:manage",
    "audit:read",
    "media:write",
  ],
  EDITOR: [
    "content:read",
    "content:write",
    "programmes:write",
    "news:write",
    "gallery:write",
    "announcements:write",
    "enquiries:read",
    "media:write",
  ],
  ADMISSIONS_STAFF: ["enquiries:read", "enquiries:write", "enquiries:export"],
};

export function can(role: string | undefined | null, capability: Capability): boolean {
  if (!role) return false;
  return PERMISSIONS[role]?.includes(capability) ?? false;
}

export const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "IN_PROGRESS",
  "COMPLETED",
  "SPAM",
] as const;

export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const ENQUIRY_STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  SPAM: "Spam",
};

export const ENQUIRY_STATUS_STYLES: Record<string, string> = {
  NEW: "bg-gold-100 text-gold-600",
  CONTACTED: "bg-blue-50 text-blue-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  SPAM: "bg-rose-50 text-rose-700",
};

export const CONTACT_STATUSES = ["NEW", "READ", "REPLIED", "ARCHIVED", "SPAM"] as const;

export const CONTACT_STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  READ: "Read",
  REPLIED: "Replied",
  ARCHIVED: "Archived",
  SPAM: "Spam",
};

export const CONTACT_METHODS = ["call", "whatsapp", "email"] as const;

export const APPLICATION_STATUSES = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "OFFERED",
  "ACCEPTED",
  "DECLINED",
  "WITHDRAWN",
  "SPAM",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  SHORTLISTED: "Shortlisted",
  OFFERED: "Offer made",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  WITHDRAWN: "Withdrawn",
  SPAM: "Spam",
};

export const APPLICATION_STATUS_STYLES: Record<string, string> = {
  SUBMITTED: "bg-gold-100 text-gold-600",
  UNDER_REVIEW: "bg-blue-50 text-blue-700",
  SHORTLISTED: "bg-indigo-50 text-indigo-700",
  OFFERED: "bg-amber-50 text-amber-700",
  ACCEPTED: "bg-emerald-50 text-emerald-700",
  DECLINED: "bg-rose-50 text-rose-700",
  WITHDRAWN: "bg-slate-100 text-slate-600",
  SPAM: "bg-rose-50 text-rose-700",
};

export const RELATIONSHIPS = ["Parent", "Guardian", "Other"] as const;

export const CHILD_GENDERS = ["female", "male", "other"] as const;

export const CHILD_GENDER_LABELS: Record<string, string> = {
  female: "Female",
  male: "Male",
  other: "Other",
};

export const CONTENT_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export const EVENT_CATEGORIES = [
  "School event",
  "Academic",
  "Sports",
  "Cultural",
  "Parents' meeting",
  "Holiday",
  "Other",
] as const;

export const GALLERY_CATEGORIES = [
  "Classroom Activities",
  "Computer Room",
  "School Gathering",
  "Learning & Play",
  "Events & Celebrations",
  "Sports & Clubs",
] as const;

export const PREFERRED_CONTACT_LABELS: Record<string, string> = {
  call: "Phone call",
  whatsapp: "WhatsApp",
  email: "Email",
};

export const SCHOOL = {
  name: "Treasure-Gold Academy",
  motto: "God Is Our Knowledge Instructor",
  address: "Igoba, Akure North, Ondo State, Nigeria",
  phonePrimary: "08067803626",
  phoneSecondary: "08060178426",
  programmeOptions: [
    "Nursery / Pre-School",
    "Primary School (Grade 1–5)",
    "Secondary School (JSS 1–3)",
  ],
} as const;
