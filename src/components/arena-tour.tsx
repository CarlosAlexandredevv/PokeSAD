"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  ARENA_TOUR_STEPS,
  clampTourIndex,
  padSpotlight,
  placeTourTooltip,
  type ArenaTourStepId,
  type TooltipPlacement,
  type TourRect,
} from "@/features/tour/arena-tour";

type ArenaTourProps = {
  open: boolean;
  stepIndex: number;
  onStepIndexChange: (index: number) => void;
  onDismiss: () => void;
};

const SPOTLIGHT_SHADOW = "0 0 0 4px #ffcb2f, 0 0 0 9999px rgba(10, 10, 28, 0.78)";

function findVisibleTourTarget(id: ArenaTourStepId): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`);
  for (const node of nodes) {
    if (node.getClientRects().length === 0) continue;
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const rect = node.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    return node;
  }
  return null;
}

function centerTourCard(
  tooltip: { width: number; height: number },
  viewport: { width: number; height: number },
): TooltipPlacement {
  return {
    top: Math.max(8, (viewport.height - tooltip.height) / 2),
    left: Math.max(8, (viewport.width - tooltip.width) / 2),
    placement: "below",
  };
}

export function ArenaTour({ open, stepIndex, onStepIndexChange, onDismiss }: ArenaTourProps) {
  const [hole, setHole] = useState<TourRect | null>(null);
  const [tooltipPos, setTooltipPos] = useState<TooltipPlacement>({
    top: 16,
    left: 16,
    placement: "below",
  });
  const cardRef = useRef<HTMLDivElement>(null);
  const scrolledStep = useRef<number | null>(null);
  const index = clampTourIndex(stepIndex);
  const step = ARENA_TOUR_STEPS[index];
  const last = index === ARENA_TOUR_STEPS.length - 1;

  const measure = useCallback(() => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const card = cardRef.current;
    const tooltip = {
      width: card?.offsetWidth ?? Math.min(368, Math.max(160, viewport.width - 16)),
      height: card?.offsetHeight ?? 200,
    };
    const target = findVisibleTourTarget(step.id);
    if (!target) {
      setHole(null);
      setTooltipPos(centerTourCard(tooltip, viewport));
      return;
    }
    if (scrolledStep.current !== index) {
      scrolledStep.current = index;
      const raw = target.getBoundingClientRect();
      const inView =
        raw.top >= 8 &&
        raw.left >= 0 &&
        raw.bottom <= viewport.height - 8 &&
        raw.right <= viewport.width;
      if (!inView) target.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    const next = target.getBoundingClientRect();
    const padded = padSpotlight(
      { top: next.top, left: next.left, width: next.width, height: next.height },
      viewport,
    );
    setHole(padded);
    setTooltipPos(placeTourTooltip(padded, tooltip, viewport));
  }, [index, step.id]);

  useLayoutEffect(() => {
    if (!open) return;
    scrolledStep.current = null;
    queueMicrotask(measure);
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    scrolledStep.current = null;
    let frames = 0;
    let raf = 0;
    const tick = () => {
      measure();
      const found = findVisibleTourTarget(step.id);
      if (!found && frames < 30) {
        frames += 1;
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    const onLayout = () => measure();
    window.addEventListener("resize", onLayout);
    window.addEventListener("scroll", onLayout, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onLayout);
      window.removeEventListener("scroll", onLayout, true);
    };
  }, [open, measure, step.id]);

  useEffect(() => {
    if (!open) return;
    const node = cardRef.current;
    if (node && !node.contains(document.activeElement)) node.focus();
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        onDismiss();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onStepIndexChange(clampTourIndex(index + 1));
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onStepIndexChange(clampTourIndex(index - 1));
        return;
      }
      if (event.key !== "Tab") return;
      const card = cardRef.current;
      if (!card) return;
      const items = [...card.querySelectorAll<HTMLElement>("button:not(:disabled)")];
      if (items.length === 0) return;
      const first = items[0];
      const lastButton = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !card.contains(active))) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && (active === lastButton || !card.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, index, onDismiss, onStepIndexChange]);

  useEffect(() => {
    if (!open) return;
    const block = (event: Event) => {
      const card = cardRef.current;
      if (card && event.target instanceof Node && card.contains(event.target)) return;
      event.preventDefault();
    };
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100]">
      {hole ? (
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
            boxShadow: SPOTLIGHT_SHADOW,
          }}
        />
      ) : (
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-v3-ink/80" />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="arena-tour-title"
        aria-describedby="arena-tour-body"
        data-slot="v3-panel"
        tabIndex={-1}
        className="absolute z-10 flex max-h-[calc(100dvh-1rem)] w-[min(23rem,calc(100vw-1rem))] flex-col gap-2.5 overflow-y-auto rounded-none border-4 border-v3-ink bg-v3-cream p-4 text-v3-ink v3-bevel-cream outline-none"
        style={{ top: tooltipPos.top, left: tooltipPos.left }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.1em] uppercase text-v3-blue">
              TUTORIAL {index + 1}/{ARENA_TOUR_STEPS.length}
            </p>
            <h2 id="arena-tour-title" className="v3-font-pixel mt-1 text-[1.125rem] leading-snug font-bold text-v3-ink">
              {step.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Fechar tutorial"
            className="shrink-0 cursor-pointer rounded-none border-2 border-v3-ink bg-white p-1.5 text-v3-ink hover:bg-v3-cream-2"
          >
            <X className="size-4" />
          </button>
        </div>
        <p id="arena-tour-body" className="v3-body text-[0.875rem] leading-relaxed text-v3-ink-2">
          {step.body}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t-2 border-v3-cream-2 pt-2.5">
          <button
            type="button"
            onClick={onDismiss}
            className="v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink bg-white px-2.5 py-1.5 text-[0.75rem] font-bold uppercase text-v3-ink hover:bg-v3-cream-2"
          >
            Pular
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onStepIndexChange(clampTourIndex(index - 1))}
              disabled={index === 0}
              className="v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink bg-white px-2.5 py-1.5 text-[0.75rem] font-bold uppercase text-v3-ink hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={() => {
                if (last) onDismiss();
                else onStepIndexChange(clampTourIndex(index + 1));
              }}
              className="v3-font-pixel cursor-pointer rounded-none border-2 border-v3-ink bg-v3-gold px-3 py-1.5 text-[0.75rem] font-bold uppercase text-v3-ink hover:brightness-105"
            >
              {last ? "Concluir" : "Próximo"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
