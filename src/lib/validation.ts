import { z } from "zod";
import {
  APPLICATION_STATUSES,
  CHILD_GENDERS,
  CONTACT_METHODS,
  CONTACT_STATUSES,
  CONTENT_STATUSES,
  ENQUIRY_STATUSES,
  RELATIONSHIPS,
  ROLES,
} from "@/lib/constants";

const phone = z
  .string()
  .trim()
  .regex(/^(?:\+?234|0)[7-9][01]\d{8}$/, "Enter a valid Nigerian mobile number, e.g. 0803 123 4567");

const optionalEmail = z
  .string()
  .trim()
  .max(160)
  .email("Enter a valid email address")
  .optional()
  .or(z.literal("").transform(() => undefined));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal("").transform(() => undefined));

const requiredText = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} is too long`);

export const admissionEnquirySchema = z.object({
  parentName: requiredText("Parent/guardian name", 2, 120),
  phone,
  email: optionalEmail,
  childName: optionalText(120),
  programmeOfInterest: requiredText("Programme of interest", 2, 120),
  preferredContactMethod: z.enum(CONTACT_METHODS).default("call"),
  message: optionalText(2000),
  consent: z.literal(true, { errorMap: () => ({ message: "Please confirm we may contact you" }) }),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export type AdmissionEnquiryInput = z.infer<typeof admissionEnquirySchema>;

export const contactMessageSchema = z.object({
  name: requiredText("Your name", 2, 120),
  phone: z
    .string()
    .trim()
    .regex(/^(?:\+?234|0)[7-9][01]\d{8}$/, "Enter a valid Nigerian mobile number")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  email: optionalEmail,
  subject: optionalText(160),
  message: requiredText("Message", 10, 3000),
  consent: z.literal(true, { errorMap: () => ({ message: "Please confirm we may contact you" }) }),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(200),
});

export const userSchema = z.object({
  name: requiredText("Name", 2, 120),
  email: z.string().trim().email("Enter a valid email address").max(160),
  role: z.enum([ROLES.SUPER_ADMIN, ROLES.EDITOR, ROLES.ADMISSIONS_STAFF]),
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .max(200)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const sectionSchema = z.object({
  heading: optionalText(200),
  eyebrow: optionalText(120),
  subheading: optionalText(400),
  body: optionalText(6000),
  imageUrl: optionalText(500),
  imageAlt: optionalText(240),
  buttonLabel: optionalText(80),
  buttonUrl: optionalText(500),
  secondaryLabel: optionalText(80),
  secondaryUrl: optionalText(500),
  visible: z.boolean().default(true),
});

export const sectionItemSchema = z.object({
  label: requiredText("Label", 1, 200),
  description: optionalText(1200),
  icon: optionalText(60),
});

export const programmeSchema = z.object({
  name: requiredText("Programme name", 2, 120),
  slug: optionalText(120),
  gradeRange: requiredText("Grade range", 1, 80),
  shortDescription: requiredText("Short description", 10, 400),
  fullDescription: optionalText(6000),
  imageUrl: optionalText(500),
  imageAlt: optionalText(240),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  status: z.enum(CONTENT_STATUSES).default("PUBLISHED"),
  seoTitle: optionalText(160),
  seoDescription: optionalText(300),
});

export const newsSchema = z.object({
  title: requiredText("Title", 3, 200),
  slug: optionalText(160),
  excerpt: optionalText(400),
  body: requiredText("Article body", 20, 30000),
  imageUrl: optionalText(500),
  imageAlt: optionalText(240),
  authorDisplayName: optionalText(120),
  category: optionalText(80),
  status: z.enum(CONTENT_STATUSES).default("DRAFT"),
  publishedAt: optionalText(40),
  seoTitle: optionalText(160),
  seoDescription: optionalText(300),
});

export const gallerySchema = z.object({
  imageUrl: requiredText("Image", 1, 500),
  altText: requiredText("Alt text", 3, 240),
  caption: optionalText(300),
  category: requiredText("Category", 2, 80),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
});

export const announcementSchema = z.object({
  title: requiredText("Title", 2, 160),
  message: requiredText("Message", 2, 500),
  linkLabel: optionalText(60),
  linkUrl: optionalText(500),
  enabled: z.boolean().default(false),
  startsAt: optionalText(40),
  endsAt: optionalText(40),
});

export const eventSchema = z.object({
  title: requiredText("Event title", 3, 180),
  slug: optionalText(160),
  summary: optionalText(400),
  description: optionalText(10000),
  location: optionalText(200),
  startsAt: requiredText("Start date and time", 4, 40),
  endsAt: optionalText(40),
  allDay: z.boolean().default(false),
  imageUrl: optionalText(500),
  imageAlt: optionalText(240),
  category: optionalText(80),
  status: z.enum(CONTENT_STATUSES).default("DRAFT"),
  featured: z.boolean().default(false),
});

export const admissionApplicationSchema = z.object({
  parentName: requiredText("Parent/guardian name", 2, 120),
  relationship: z.enum(RELATIONSHIPS).default("Parent"),
  phone,
  email: optionalEmail,
  preferredContactMethod: z.enum(CONTACT_METHODS).default("call"),
  childName: requiredText("Child's full name", 2, 120),
  childDateOfBirth: optionalText(40),
  childGender: z.enum(CHILD_GENDERS).optional(),
  programmeOfInterest: requiredText("Programme", 2, 120),
  previousSchool: optionalText(160),
  currentClass: optionalText(80),
  medicalNotes: optionalText(1000),
  additionalNotes: optionalText(2000),
  consent: z.literal(true, { errorMap: () => ({ message: "Please confirm the declaration" }) }),
  website: z.string().max(0, "Spam detected").optional().or(z.literal("")),
});

export type AdmissionApplicationInput = z.infer<typeof admissionApplicationSchema>;

export const applicationUpdateSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  assignedToId: optionalText(60),
  note: optionalText(2000),
});

export const settingsSchema = z.object({
  schoolName: requiredText("School name", 2, 160),
  motto: requiredText("Motto", 2, 200),
  address: requiredText("Address", 3, 300),
  phonePrimary: phone,
  phoneSecondary: z.string().trim().regex(/^(?:\+?234|0)[7-9][01]\d{8}$/, "Enter a valid phone number").optional().or(z.literal("").transform(() => undefined)),
  whatsappNumber: phone,
  officialEmail: optionalEmail,
  openingHours: optionalText(300),
  mapEmbedUrl: optionalText(1000),
  facebookUrl: optionalText(500),
  instagramUrl: optionalText(500),
  xUrl: optionalText(500),
  youtubeUrl: optionalText(500),
  logoUrl: optionalText(500),
  faviconUrl: optionalText(500),
  defaultSeoTitle: requiredText("Default SEO title", 2, 200),
  defaultSeoDescription: requiredText("Default SEO description", 10, 400),
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES),
  assignedToId: optionalText(60),
  note: optionalText(2000),
});

export const contactUpdateSchema = z.object({
  status: z.enum(CONTACT_STATUSES),
});

export const allowedImageTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
