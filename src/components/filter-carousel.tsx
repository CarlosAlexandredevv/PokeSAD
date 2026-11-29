"use client";

import { useRef, type ReactNode } from "react";
import { playRetroSelectSound } from "@/features/audio/sound-effects";
import { cn } from "@/lib/utils";

type FilterCarouselProps = {
  label: string;
  children: ReactNode;
  className?: string;
  arrowClassName?: string;
};

/** Faixa horizontal com setas, para a lista de filtros não esticar a tela. */
export function FilterCarousel({
  label,
  children,
  className,
  arrowClassName,
}: FilterCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  function step(direction: -1 | 1) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    playRetroSelectSound();
    const first = scroller.firstElementChild;
    const firstWidth = first instanceof HTMLElement ? first.getBoundingClientRect().width : 0;
    const amount =
      firstWidth >= scroller.clientWidth - 8
        ? scroller.clientWidth
        : Math.max(scroller.clientWidth * 0.72, 120);
    scroller.scrollBy({ left: direction * amount, behavior: "smooth" });
  }

  return (
    <div className={cn("min-w-0", className)}>
      <div className="flex min-w-0 items-stretch gap-1">
        <button
          type="button"
          aria-label={`Anterior em ${label}`}
          onClick={() => step(-1)}
          className={cn(
            "v3-font-pixel flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center border-2 text-[1.125rem]",
            arrowClassName,
          )}
        >
          ‹
        </button>
        <div
          ref={scrollerRef}
          className="flex min-w-0 flex-1 snap-x snap-mandatory items-stretch gap-1.5 overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        <button
          type="button"
          aria-label={`Próximo em ${label}`}
          onClick={() => step(1)}
          className={cn(
            "v3-font-pixel flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center border-2 text-[1.125rem]",
            arrowClassName,
          )}
        >
          ›
        </button>
      </div>
    </div>
  );
}
