"use client";

import type { ReactNode } from "react";
import { playRetroSelectSound } from "@/features/audio/sound-effects";
import { cn } from "@/lib/utils";

type CardAccordionProps = {
  title: string;
  summary: string;
  children: ReactNode;
  className?: string;
  titleClassName?: string;
  summaryClassName?: string;
};

/** Card inteiro que abre e fecha. Fechado, o título mostra a escolha atual. */
export function CardAccordion({
  title,
  summary,
  children,
  className,
  titleClassName,
  summaryClassName,
}: CardAccordionProps) {
  return (
    <details className={cn("group/card rounded-none", className)}>
      <summary
        onClick={() => playRetroSelectSound()}
        className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2 [&::-webkit-details-marker]:hidden"
      >
        <span className="min-w-0">
          <span
            className={cn(
              "v3-font-pixel block text-[0.875rem] font-bold tracking-[0.1em] uppercase",
              titleClassName,
            )}
          >
            {title}
          </span>
          <span className={cn("v3-caption block truncate text-[0.75rem]", summaryClassName)}>
            {summary}
          </span>
        </span>
        <span aria-hidden="true" className="v3-font-pixel shrink-0 text-[1rem] group-open/card:hidden">
          ▾
        </span>
        <span aria-hidden="true" className="v3-font-pixel hidden shrink-0 text-[1rem] group-open/card:inline">
          ▴
        </span>
      </summary>
      <div className="border-t-2 border-v3-ink px-3.5 py-3">{children}</div>
    </details>
  );
}
