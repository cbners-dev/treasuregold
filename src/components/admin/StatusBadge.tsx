import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  labels,
  styles,
}: {
  status: string;
  labels: Record<string, string>;
  styles?: Record<string, string>;
}) {
  return (
    <span
      className={cn(
        "badge",
        styles?.[status] ?? "bg-slate-100 text-slate-700"
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}
