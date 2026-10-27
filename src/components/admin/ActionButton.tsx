"use client";

import { cn } from "@/lib/utils";

export function ActionButton({
  action,
  id,
  fields,
  label,
  confirmMessage,
  tone = "danger",
  className,
  title,
}: {
  action: (formData: FormData) => Promise<void>;
  id?: string;
  fields?: Record<string, string>;
  label: string;
  confirmMessage?: string;
  tone?: "danger" | "neutral" | "success";
  className?: string;
  title?: string;
}) {
  return (
    <form
      action={action}
      className="inline-flex"
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      {id ? <input type="hidden" name="id" value={id} /> : null}
      {fields
        ? Object.entries(fields).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)
        : null}
      <button
        type="submit"
        title={title ?? label}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
          tone === "danger" && "border-red-200 bg-white text-red-700 hover:bg-red-50",
          tone === "neutral" && "border-line bg-white text-navy hover:bg-cream",
          tone === "success" && "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50",
          className
        )}
      >
        {label}
      </button>
    </form>
  );
}
