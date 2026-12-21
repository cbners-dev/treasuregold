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
            "group inline-flex items-center gap-2.5 text-[0.66rem] font-bold uppercase tracking-[0.2em] sm:text-[0.7rem] sm:tracking-[0.22em]",
            tone === "dark" ? "text-gold" : "text-gold-600"
          )}
        >
          <span className="h-px w-6 bg-gold transition-all duration-300 group-hover:w-9 sm:w-8" />
          {eyebrow}
        </p>
      ) : null}
      <h2
        className={cn(
          "mt-2.5 font-display text-[1.7rem] font-bold leading-[1.14] sm:mt-3 sm:text-[2.3rem] sm:leading-[1.12] lg:text-[2.65rem]",
          tone === "dark" ? "text-white" : "text-navy"
        )}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-3 text-[0.94rem] leading-7 sm:mt-4 sm:text-base sm:leading-8",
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
