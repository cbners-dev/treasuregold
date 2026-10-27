"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitContactMessage } from "@/app/actions/public";
import { initialFormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContactMessage, initialFormState);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.errors ?? {};

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state.status]);

  return (
    <div className="rounded-[2rem] border border-line bg-white p-6 shadow-lift sm:p-8">
      <p className="text-[0.68rem] font-bold uppercase tracking-[0.2em] text-gold-600">Send a message</p>
      <h2 className="mt-2 font-display text-2xl font-bold text-navy sm:text-3xl">How can we help?</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Use this form for general questions. For admission enquiries, the{" "}
        <Link href="/admissions#enquiry" className="font-semibold text-navy underline decoration-gold/60 underline-offset-4">
          admissions form
        </Link>{" "}
        helps us respond faster.
      </p>

      {state.status === "success" ? (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" role="status">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <p className="text-sm leading-6 text-emerald-800">{state.message}</p>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4" role="alert">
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

      <form ref={formRef} action={formAction} className="mt-5 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="field-label">
              Your name <span className="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              className="input"
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name ? <p className="field-error">{errors.name[0]}</p> : null}
          </div>
          <div>
            <label htmlFor="contact-phone" className="field-label">
              Phone <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className="input"
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone ? <p className="field-error">{errors.phone[0]}</p> : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-email" className="field-label">
              Email <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              className="input"
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email ? <p className="field-error">{errors.email[0]}</p> : null}
          </div>
          <div>
            <label htmlFor="contact-subject" className="field-label">
              Subject <span className="font-normal text-muted">(optional)</span>
            </label>
            <input id="contact-subject" name="subject" type="text" className="input" />
          </div>
        </div>

        <div>
          <label htmlFor="contact-message" className="field-label">
            Message <span className="text-danger" aria-hidden="true">*</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            required
            className="textarea"
            placeholder="Write your message here…"
            aria-invalid={Boolean(errors.message)}
          />
          {errors.message ? <p className="field-error">{errors.message[0]}</p> : null}
        </div>

        <div>
          <label className="flex items-start gap-3 text-sm leading-6 text-muted">
            <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0 accent-[#D6A51D]" />
            <span>
              I agree that the school may contact me about this message.
              <span className="text-danger" aria-hidden="true"> *</span>
            </span>
          </label>
          {errors.consent ? <p className="field-error">{errors.consent[0]}</p> : null}
        </div>

        <div className="hidden" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <button type="submit" disabled={pending} className={cn("btn-primary w-full", pending && "opacity-80")}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Sending…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" /> Send Message
            </>
          )}
        </button>
      </form>
    </div>
  );
}
