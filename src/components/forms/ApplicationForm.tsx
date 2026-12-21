"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  Loader2,
  MessageCircle,
  Phone,
  Printer,
  Send,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { upload } from "@vercel/blob/client";
import { submitAdmissionApplication } from "@/app/actions/public";
import { initialFormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

const CONTACT_METHODS = [
  { value: "call", label: "Phone call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

const RELATIONSHIPS = ["Parent", "Guardian", "Other"];
const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Prefer not to say" },
];

const DOCUMENT_FIELDS = [
  { field: "birthCertificate", label: "Birth certificate" },
  { field: "reportCard", label: "Recent report card" },
  { field: "otherDocument", label: "Other document" },
] as const;

type DirectDocument = {
  field: string;
  pathname: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  status: "uploading" | "done" | "error";
  error?: string;
};

export function ApplicationForm({
  programmeOptions,
  phonePrimary,
  whatsappNumber,
  whatsappMessage,
  defaultProgramme,
  directUpload = false,
  maxFileMb = 4,
  maxTotalMb = 10,
}: {
  programmeOptions: string[];
  phonePrimary: string;
  whatsappNumber: string;
  whatsappMessage: string;
  defaultProgramme?: string;
  directUpload?: boolean;
  maxFileMb?: number;
  maxTotalMb?: number;
}) {
  const [state, formAction, pending] = useActionState(submitAdmissionApplication, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const sessionRef = useRef("");
  const [sessionId, setSessionId] = useState("");
  const [documents, setDocuments] = useState<Record<string, DirectDocument | undefined>>({});
  const errors = state.errors ?? {};

  const updating = Object.values(documents).some((document) => document?.status === "uploading");
  const uploadedDocuments = Object.values(documents)
    .filter((document): document is DirectDocument => document?.status === "done")
    .map(({ field, pathname, originalFilename, mimeType, fileSize }) => ({
      field,
      pathname,
      originalFilename,
      mimeType,
      fileSize,
    }));

  function setDocument(field: string, value: DirectDocument | undefined) {
    setDocuments((previous) => ({ ...previous, [field]: value }));
  }

  async function handleDocument(field: string, file: File) {
    const maxBytes = maxFileMb * 1024 * 1024;
    const totalBytes = maxTotalMb * 1024 * 1024;
    const current = Object.values(documents).filter(
      (document) => document && document.field !== field && document.status !== "error"
    );
    const otherBytes = current.reduce((sum, document) => sum + (document?.fileSize ?? 0), 0);

    if (file.size > maxBytes) {
      setDocument(field, {
        field,
        pathname: "",
        originalFilename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        status: "error",
        error: `Choose a file smaller than ${maxFileMb} MB.`,
      });
      return;
    }
    if (otherBytes + file.size > totalBytes) {
      setDocument(field, {
        field,
        pathname: "",
        originalFilename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        status: "error",
        error: `Documents must total ${maxTotalMb} MB or less.`,
      });
      return;
    }

    if (!sessionRef.current) sessionRef.current = crypto.randomUUID();
    const activeSession = sessionRef.current;
    setSessionId(activeSession);

    setDocument(field, {
      field,
      pathname: "",
      originalFilename: file.name,
      mimeType: file.type,
      fileSize: file.size,
      status: "uploading",
    });

    const safeName =
      file.name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[^A-Za-z0-9]+/, "").slice(0, 100) || "document";

    try {
      const blob = await upload(`applications/${activeSession}/${safeName}`, file, {
        access: "private",
        handleUploadUrl: "/api/blob/application-upload",
        clientPayload: JSON.stringify({ sessionId: activeSession }),
      });
      setDocument(field, {
        field,
        pathname: blob.pathname,
        originalFilename: file.name,
        mimeType: blob.contentType || file.type,
        fileSize: file.size,
        status: "done",
      });
    } catch (error) {
      setDocument(field, {
        field,
        pathname: "",
        originalFilename: file.name,
        mimeType: file.type,
        fileSize: file.size,
        status: "error",
        error: error instanceof Error ? error.message : "Upload failed. Please try again.",
      });
    }
  }

  if (state.status === "success") {
    return (
      <div className="relative overflow-hidden rounded-[2rem] border border-emerald-200 bg-white p-6 shadow-lift sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-500/30" />
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold text-navy sm:text-3xl">Application received</h2>
        <p className="mt-2 text-sm leading-7 text-ink/75">{state.message}</p>

        {state.reference ? (
          <div className="mt-5 rounded-2xl border border-gold/40 bg-gold-100/60 p-5">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold-600">Your reference number</p>
            <p className="mt-1 font-display text-2xl font-bold tracking-wide text-navy sm:text-3xl">{state.reference}</p>
            <p className="mt-2 text-xs leading-6 text-ink/70">
              Quote this reference whenever you call or message the school about this application. Please write it down
              or take a screenshot.
            </p>
          </div>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <a href={`tel:+234${phonePrimary.replace(/\D/g, "").replace(/^0/, "")}`} className="btn-navy">
            <Phone className="h-4 w-4" /> Call the school
          </a>
          <a
            href={`https://wa.me/${whatsappNumber.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(whatsappMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5 text-xs text-muted">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 font-bold text-navy hover:text-gold-600">
            <Printer className="h-3.5 w-3.5" /> Print this page
          </button>
          <span aria-hidden="true">·</span>
          <Link href="/" className="font-bold text-navy hover:text-gold-600">
            Back to the website
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-lift sm:p-8">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold-400 to-gold/30" />
      <div className="mb-6">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-gold-600">Online application</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-navy sm:text-3xl">Tell us about your child</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Fields marked <span aria-hidden="true">*</span> are required. Submitting this form does not commit you to a
          place — the school will contact you to confirm availability and the next steps. See our{" "}
          <Link href="/privacy" className="font-semibold text-navy underline decoration-gold/60 underline-offset-4">
            privacy policy
          </Link>
          .
        </p>
      </div>

      {state.status === "error" ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4" role="alert">
          <p className="text-sm font-semibold text-red-800">{state.message}</p>
          {Object.keys(errors).length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-red-700">
              {Object.entries(errors).flatMap(([field, messages]) =>
                (messages ?? []).map((message) => <li key={`${field}-${message}`}>{message}</li>)
              )}
            </ul>
          ) : null}
        </div>
      ) : null}

      <form
        ref={formRef}
        action={formAction}
        className="space-y-8"
        noValidate
        onSubmit={(event) => {
          if (updating) event.preventDefault();
        }}
      >
        <FormSection step="01" title="Parent or guardian" description="Who should the school contact?">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" name="parentName" required errors={errors.parentName}>
              <input
                id="parentName"
                name="parentName"
                type="text"
                autoComplete="name"
                required
                className="input"
                placeholder="e.g. Mrs. Adebayo Ojo"
                aria-invalid={Boolean(errors.parentName)}
              />
            </Field>
            <Field label="Relationship to child" name="relationship">
              <select id="relationship" name="relationship" className="select" defaultValue="Parent">
                {RELATIONSHIPS.map((relationship) => (
                  <option key={relationship} value={relationship}>
                    {relationship}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone number" name="phone" required errors={errors.phone} hint="A number we can reach you on">
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                className="input"
                placeholder="0803 123 4567"
                aria-invalid={Boolean(errors.phone)}
              />
            </Field>
            <Field label="Email address" name="email" errors={errors.email} hint="Optional">
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="input"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
              />
            </Field>
          </div>

          <fieldset>
            <legend className="field-label">Preferred contact method</legend>
            <div className="grid gap-2 min-[420px]:grid-cols-3">
              {CONTACT_METHODS.map((method, index) => (
                <label
                  key={method.value}
                  className="flex min-h-[2.75rem] cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[0.8rem] font-semibold text-navy transition hover:border-gold/60 has-[:checked]:border-gold has-[:checked]:bg-gold-100 has-[:checked]:shadow-sm sm:text-xs"
                >
                  <input
                    type="radio"
                    name="preferredContactMethod"
                    value={method.value}
                    defaultChecked={index === 0}
                    className="h-3.5 w-3.5 shrink-0 accent-[#D6A51D]"
                  />
                  {method.label}
                </label>
              ))}
            </div>
          </fieldset>
        </FormSection>

        <FormSection step="02" title="Your child" description="Details help the school place your child correctly.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Child's full name" name="childName" required errors={errors.childName}>
              <input
                id="childName"
                name="childName"
                type="text"
                required
                className="input"
                placeholder="e.g. Tolu Ojo"
                aria-invalid={Boolean(errors.childName)}
              />
            </Field>
            <Field label="Date of birth" name="childDateOfBirth" errors={errors.childDateOfBirth} hint="Optional">
              <input
                id="childDateOfBirth"
                name="childDateOfBirth"
                type="date"
                className="input"
                aria-invalid={Boolean(errors.childDateOfBirth)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gender" name="childGender" hint="Optional">
              <select id="childGender" name="childGender" className="select" defaultValue="">
                <option value="">Select</option>
                {GENDERS.map((gender) => (
                  <option key={gender.value} value={gender.value}>
                    {gender.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Programme applying for" name="programmeOfInterest" required errors={errors.programmeOfInterest}>
              <select
                id="programmeOfInterest"
                name="programmeOfInterest"
                required
                defaultValue={defaultProgramme && programmeOptions.includes(defaultProgramme) ? defaultProgramme : ""}
                className="select"
                aria-invalid={Boolean(errors.programmeOfInterest)}
              >
                <option value="" disabled>
                  Select a class or stage
                </option>
                {programmeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
                <option value="Not sure yet">Not sure yet — please advise</option>
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Current or previous school" name="previousSchool" errors={errors.previousSchool} hint="Optional">
              <input
                id="previousSchool"
                name="previousSchool"
                type="text"
                className="input"
                placeholder="Name of school"
                aria-invalid={Boolean(errors.previousSchool)}
              />
            </Field>
            <Field label="Current class" name="currentClass" errors={errors.currentClass} hint="Optional">
              <input
                id="currentClass"
                name="currentClass"
                type="text"
                className="input"
                placeholder="e.g. Grade 2"
                aria-invalid={Boolean(errors.currentClass)}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection step="03" title="Health and other information" description="Optional, but it helps the school prepare.">
          <Field
            label="Medical conditions or allergies"
            name="medicalNotes"
            errors={errors.medicalNotes}
            hint="Optional"
          >
            <textarea
              id="medicalNotes"
              name="medicalNotes"
              rows={3}
              className="textarea"
              placeholder="Anything the school should know, e.g. asthma, allergies, medication."
              aria-invalid={Boolean(errors.medicalNotes)}
            />
          </Field>
          <Field label="Anything else we should know?" name="additionalNotes" errors={errors.additionalNotes} hint="Optional">
            <textarea
              id="additionalNotes"
              name="additionalNotes"
              rows={3}
              className="textarea"
              placeholder="e.g. preferred start date, sibling at the school, special arrangements."
              aria-invalid={Boolean(errors.additionalNotes)}
            />
          </Field>
        </FormSection>

        <FormSection
          step="04"
          title="Supporting documents"
          description={`Optional. PDF, JPEG, PNG or WebP — maximum ${maxFileMb} MB each and ${maxTotalMb} MB total.`}
        >
          {directUpload ? (
            <>
              <input type="hidden" name="uploadSessionId" value={sessionId} />
              <input type="hidden" name="uploadedDocuments" value={JSON.stringify(uploadedDocuments)} />
              <div className="grid gap-4 sm:grid-cols-3">
                {DOCUMENT_FIELDS.map((documentField) => (
                  <DirectDocumentField
                    key={documentField.field}
                    label={documentField.label}
                    name={documentField.field}
                    document={documents[documentField.field]}
                    maxFileMb={maxFileMb}
                    onSelect={(file) => handleDocument(documentField.field, file)}
                    errors={errors[documentField.field]}
                  />
                ))}
              </div>
              <p className="flex items-start gap-2 rounded-xl bg-cream-50 px-4 py-3 text-[0.72rem] leading-5 text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                Documents upload securely while you fill the form and are stored privately. Only authorised admissions
                staff can open them. If an upload fails, you can still submit without documents and bring copies to the
                school.
              </p>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <DocumentField label="Birth certificate" name="birthCertificate" errors={errors.birthCertificate} />
                <DocumentField label="Recent report card" name="reportCard" errors={errors.reportCard} />
                <DocumentField label="Other document" name="otherDocument" errors={errors.otherDocument} />
              </div>
              <p className="flex items-start gap-2 rounded-xl bg-cream-50 px-4 py-3 text-[0.72rem] leading-5 text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                Documents are stored privately and are only opened by authorised admissions staff. If uploading fails,
                you can submit without documents and bring copies to the school.
              </p>
            </>
          )}
        </FormSection>

        <div>
          <label className="flex items-start gap-3 text-sm leading-6 text-muted">
            <input
              type="checkbox"
              name="consent"
              required
              className="mt-1 h-4 w-4 shrink-0 rounded border-line accent-[#D6A51D]"
            />
            <span>
              I confirm the information above is accurate, and I agree that Treasure-Gold Academy may contact me about
              this application using the details I have provided.
              <span className="text-danger" aria-hidden="true"> *</span>
            </span>
          </label>
          {errors.consent ? <p className="field-error">{errors.consent[0]}</p> : null}
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <button
          type="submit"
          disabled={pending || updating}
          className={cn("btn-primary w-full", (pending || updating) && "opacity-80")}
        >
          {updating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Uploading documents…
            </>
          ) : pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Submitting application…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" /> Submit Application
            </>
          )}
        </button>
        <p className="text-center text-[0.7rem] leading-5 text-muted">
          You will receive a reference number on the next screen. Keep it for your records.
        </p>
      </form>
    </div>
  );
}

function FormSection({
  step,
  title,
  description,
  children,
}: {
  step: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 border-t border-line pt-6 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cream text-[0.68rem] font-bold text-gold-600">
          {step}
        </span>
        <div>
          <h3 className="font-display text-lg font-bold text-navy">{title}</h3>
          <p className="text-xs leading-5 text-muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function DirectDocumentField({
  label,
  name,
  document,
  maxFileMb,
  onSelect,
  errors,
}: {
  label: string;
  name: string;
  document?: DirectDocument;
  maxFileMb: number;
  onSelect: (file: File) => void;
  errors?: string[];
}) {
  const inputId = `${name}-file`;
  const status = document?.status;

  return (
    <div>
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <label
        htmlFor={inputId}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-cream-50 px-3 py-5 text-center transition hover:border-gold hover:bg-cream-100",
          status === "done" && "border-emerald-300 bg-emerald-50",
          status === "error" && "border-red-300 bg-red-50"
        )}
      >
        {status === "uploading" ? (
          <Loader2 className="h-5 w-5 animate-spin text-gold-600" />
        ) : status === "done" ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        ) : (
          <UploadCloud className="h-5 w-5 text-gold-600" />
        )}
        <span className="text-[0.68rem] font-semibold text-navy">
          {status === "uploading" ? "Uploading…" : status === "done" ? "Uploaded" : status === "error" ? "Try again" : "Choose file"}
        </span>
        <span className="max-w-full truncate text-[0.6rem] text-muted" title={document?.originalFilename}>
          {document?.originalFilename ?? `Max ${maxFileMb} MB`}
        </span>
      </label>
      <input
        id={inputId}
        name={name}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
          event.target.value = "";
        }}
      />
      {status === "error" && document?.error ? <p className="field-error">{document.error}</p> : null}
      {errors?.length ? <p className="field-error">{errors[0]}</p> : null}
    </div>
  );
}

function DocumentField({
  label,
  name,
  errors,
}: {
  label: string;
  name: string;
  errors?: string[];
}) {
  const [fileName, setFileName] = useState("");
  return (
    <div>
      <label htmlFor={name} className="field-label">
        {label}
      </label>
      <label
        htmlFor={name}
        className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-cream-50 px-3 py-5 text-center transition hover:border-gold hover:bg-cream-100"
      >
        <FileText className="h-5 w-5 text-gold-600" />
        <span className="text-[0.68rem] font-semibold text-navy">{fileName ? "Change file" : "Choose file"}</span>
        <span className="max-w-full truncate text-[0.6rem] text-muted" title={fileName || undefined}>
          {fileName || "Max 4 MB"}
        </span>
      </label>
      <input
        id={name}
        name={name}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-describedby={errors?.length ? `${name}-error` : undefined}
        onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
      />
      {errors?.length ? (
        <p id={`${name}-error`} className="field-error">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}

function Field({
  label,
  name,
  required,
  hint,
  errors,
  children,
}: {
  label: string;
  name: string;
  required?: boolean;
  hint?: string;
  errors?: string[];
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="field-label">
        {label}
        {required ? (
          <span className="text-danger" aria-hidden="true"> *</span>
        ) : hint ? (
          <span className="ml-1 font-normal text-muted">({hint})</span>
        ) : null}
      </label>
      {children}
      {errors?.length ? (
        <p id={`${name}-error`} className="field-error">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
