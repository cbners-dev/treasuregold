"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { initialFormState, type FormState } from "@/lib/form-state";
import { cn } from "@/lib/utils";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function ActionForm({
  action,
  children,
  submitLabel = "Save changes",
  pendingLabel = "Saving…",
  className,
  submitClassName,
  confirmMessage,
  resetOnSuccess = false,
  successMessage,
  footer,
}: {
  action: Action;
  children: React.ReactNode;
  submitLabel?: string;
  pendingLabel?: string;
  className?: string;
  submitClassName?: string;
  confirmMessage?: string;
  resetOnSuccess?: boolean;
  successMessage?: string;
  footer?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, initialFormState);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status !== "success") return;
    if (state.redirectTo) {
      router.push(state.redirectTo);
      return;
    }
    if (resetOnSuccess) formRef.current?.reset();
    router.refresh();
  }, [state, router, resetOnSuccess]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      {children}

      {state.status === "error" ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3" role="alert">
          <p className="flex items-start gap-2 text-sm font-semibold text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {state.message}
          </p>
          {state.errors && Object.keys(state.errors).length ? (
            <ul className="mt-2 list-disc space-y-1 pl-6 text-xs text-red-700">
              {Object.entries(state.errors).flatMap(([field, messages]) =>
                (messages ?? []).map((message) => <li key={`${field}-${message}`}>{message}</li>)
              )}
            </ul>
          ) : null}
        </div>
      ) : null}

      {state.status === "success" ? (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3" role="status">
          <p className="flex items-start gap-2 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            {successMessage ?? state.message}
          </p>
        </div>
      ) : null}

      <div className={cn("mt-5 flex flex-wrap items-center gap-3", footer ? "justify-between" : "")}>
        <button type="submit" disabled={pending} className={cn("admin-btn", submitClassName)}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> {pendingLabel}
            </>
          ) : (
            submitLabel
          )}
        </button>
        {footer}
      </div>
    </form>
  );
}
