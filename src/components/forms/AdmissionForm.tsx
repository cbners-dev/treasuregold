"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MessageCircle, Phone, Send } from "lucide-react";
import { submitAdmissionEnquiry } from "@/app/actions/public";
import { initialFormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

const CONTACT_METHODS = [
  { value: "call", label: "Phone call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

export function AdmissionForm({
  programmeOptions,
  phonePrimary,
  whatsappNumber,
  whatsappMessage,
  defaultProgramme,
}: {
  programmeOptions: string[];
  phonePrimary: string;
  whatsappNumber: string;
  whatsappMessage: string;
  defaultProgramme?: string;
}) {
  const [state, formAction, pending] = useActionState(submitAdmissionEnquiry, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state.status]);

  const errors = state.errors ?? {};

  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-line bg-white p-6 shadow-lift sm:p-8">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold via-gold-400 to-gold/30" />
      <div className="mb-6">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-gold-600">Admission enquiry</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-navy sm:text-3xl">Tell us about your child</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Fields marked <span aria-hidden="true">*</span> are required. We only collect what we need to respond to your
          enquiry — see our{" "}
          <Link href="/privacy" className="font-semibold text-navy underline decoration-gold/60 underline-offset-4">
            privacy policy
          </Link>
          .
        </p>
      </div>

      {state.status === "success" ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5" role="status">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="font-semibold text-emerald-900">Enquiry received</p>
              <p className="mt-1 text-sm leading-6 text-emerald-800">{state.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`tel:+234${phonePrimary.replace(/\D/g, "").replace(/^0/, "")}`} className="btn-navy btn-sm">
                  <Phone className="h-4 w-4" /> Call the school
                </a>
                <a
                  href={`https://wa.me/${whatsappNumber.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(whatsappMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline btn-sm"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}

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

      <form ref={formRef} action={formAction} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Parent / guardian full name" name="parentName" required errors={errors.parentName}>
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
          <Field label="Child's name" name="childName" errors={errors.childName} hint="Optional">
            <input
              id="childName"
              name="childName"
              type="text"
              className="input"
              placeholder="Child's first name"
              aria-invalid={Boolean(errors.childName)}
            />
          </Field>
        </div>

        <Field label="Programme of interest" name="programmeOfInterest" required errors={errors.programmeOfInterest}>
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

        <Field label="Message" name="message" errors={errors.message} hint="Optional — tell us anything that will help us">
          <textarea
            id="message"
            name="message"
            rows={4}
            className="textarea"
            placeholder="e.g. We would like to visit the school and ask about Primary Grade 2."
            aria-invalid={Boolean(errors.message)}
          />
        </Field>

        <div>
          <label className="flex items-start gap-3 text-sm leading-6 text-muted">
            <input
              type="checkbox"
              name="consent"
              required
              className="mt-1 h-4 w-4 shrink-0 rounded border-line accent-[#D6A51D]"
            />
            <span>
              I agree that Treasure-Gold Academy may contact me about this enquiry using the details I have provided.
              <span className="text-danger" aria-hidden="true"> *</span>
            </span>
          </label>
          {errors.consent ? <p className="field-error">{errors.consent[0]}</p> : null}
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <button type="submit" disabled={pending} className={cn("btn-primary w-full", pending && "opacity-80")}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Sending enquiry…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" /> Submit Enquiry
            </>
          )}
        </button>
        <p className="text-center text-[0.7rem] leading-5 text-muted">
          Your details are stored securely and are only visible to authorised school staff.
        </p>
      </form>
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
