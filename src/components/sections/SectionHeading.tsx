import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "light",
  className,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "inline-flex items-center gap-2.5 text-[0.7rem] font-bold uppercase tracking-[0.22em]",
            tone === "dark" ? "text-gold" : "text-gold-600"
          )}
        >
          <span className={cn("h-px w-8", tone === "dark" ? "bg-gold" : "bg-gold")} />
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={cn(
          "mt-3 font-display text-[2rem] font-bold leading-[1.12] sm:text-[2.5rem] lg:text-[2.8rem]",
          tone === "dark" ? "text-white" : "text-navy"
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4 text-[0.98rem] leading-8 sm:text-base",
            tone === "dark" ? "text-white/65" : "text-muted"
          )}
        >
          {description}
        </p>
      ) : null}
      {children}
    </div>
  );
}
