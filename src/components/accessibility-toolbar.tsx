"use client";

import { Sparkles, RotateCcw, ChevronUp, Accessibility } from "lucide-react";
import { useAccessibility } from "@/components/accessibility-provider";

/**
 * Ícone de círculo meio preenchido inspirado no controle padrão do portal gov.br
 * e nas diretrizes internacionais de acessibilidade (e-MAG / W3C).
 */
export function GovBrContrastIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3 A 9 9 0 0 1 12 21 Z" fill="currentColor" />
    </svg>
  );
}

export function AccessibilityToolbar() {
  const {
    toolbarCollapsed,
    setToolbarCollapsed,
    highContrast,
    reduceMotion,
    motionReduced,
    textScale,
    isCustomized,
    update,
    reset,
  } = useAccessibility();

  return (
    <aside
      id="accessibility-panel"
      hidden={toolbarCollapsed}
      aria-label="Barra de acessibilidade"
      className="accessibility-toolbar flex w-full max-w-full shrink-0 flex-wrap items-center justify-between gap-2 border-b-4 border-v3-ink bg-v3-night-2 px-3 py-1.5 text-[min(0.8125rem,3.8vw)] text-v3-cream sm:px-6 sm:text-[0.8125rem] select-none"
    >
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          data-accessibility-collapse
          aria-label="Recolher barra de acessibilidade"
          aria-controls="accessibility-panel"
          aria-expanded="true"
          onClick={() => setToolbarCollapsed(true)}
          className="inline-flex min-h-[36px] min-w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream text-v3-ink hover:bg-v3-cream-2"
          title="Recolher barra de acessibilidade"
        >
          <ChevronUp aria-hidden="true" className="size-[16px]" />
        </button>

        <span className="size-2 shrink-0 bg-v3-gold hidden sm:inline-block" aria-hidden="true" />
        <span className="v3-font-pixel min-w-0 text-[min(0.8125rem,3.8vw)] font-bold tracking-[0.08em] uppercase text-v3-gold sm:text-[0.8125rem] [overflow-wrap:anywhere]">
          ACESSIBILIDADE
        </span>
      </div>

      <div className="flex max-w-full flex-wrap items-center justify-end gap-[6px] sm:gap-2">
        {/* 1. Alto Contraste */}
        <button
          type="button"
          aria-label={
            highContrast
              ? "Desativar modo de alto contraste"
              : "Ativar modo de alto contraste"
          }
          aria-pressed={highContrast}
          title={
            highContrast
              ? "Desativar alto contraste (restaura o visual padrão)"
              : "Ativar alto contraste (fundo preto e texto branco)"
          }
          onClick={() => update({ highContrast: !highContrast })}
          className={`v3-font-pixel inline-flex min-h-[36px] max-w-full cursor-pointer items-center gap-[6px] rounded-none border-2 px-[8px] py-[4px] text-[min(0.75rem,3.4vw)] font-bold uppercase tracking-[0.04em] transition-colors sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[0.75rem] sm:tracking-[0.06em] ${
            highContrast
              ? "border-white bg-white text-black"
              : "border-v3-ink bg-v3-cream text-v3-ink hover:bg-v3-cream-2"
          }`}
        >
          <GovBrContrastIcon className="size-[14px] shrink-0" />
          <span className="hidden sm:inline">ALTO CONTRASTE</span>
          <span className="sm:hidden">CONTRASTE</span>
        </button>

        {/* 2. Escala de texto */}
        <div
          role="group"
          aria-label="Tamanho do texto"
          className="inline-flex max-w-full items-center overflow-hidden rounded-none border-2 border-v3-ink bg-v3-cream text-v3-ink"
        >
          <button
            type="button"
            aria-label="Diminuir tamanho do texto"
            disabled={textScale <= 100}
            onClick={() => update({ textScale: Math.max(100, textScale - 25) })}
            className="v3-font-pixel min-h-[36px] cursor-pointer border-r-2 border-v3-ink px-[8px] py-[4px] text-[min(0.8125rem,3.6vw)] font-bold hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:py-1 sm:text-[0.8125rem]"
            title="Diminuir tamanho do texto (passos de 25%)"
          >
            A−
          </button>
          <output
            aria-live="polite"
            aria-label={`Tamanho do texto: ${textScale}%`}
            className="v3-font-mono min-w-[44px] px-[6px] text-center text-[min(0.8125rem,3.6vw)] font-semibold tabular-nums text-v3-ink sm:min-w-[3.25rem] sm:px-1.5 sm:text-[0.8125rem]"
          >
            {textScale}%
          </output>
          <button
            type="button"
            aria-label="Aumentar tamanho do texto"
            disabled={textScale >= 200}
            onClick={() => update({ textScale: Math.min(200, textScale + 25) })}
            className="v3-font-pixel min-h-[36px] cursor-pointer border-l-2 border-v3-ink px-[8px] py-[4px] text-[min(0.8125rem,3.6vw)] font-bold hover:bg-v3-cream-2 disabled:cursor-not-allowed disabled:opacity-40 sm:px-2.5 sm:py-1 sm:text-[0.8125rem]"
            title="Aumentar tamanho do texto (até 200%)"
          >
            A+
          </button>
        </div>

        {/* 3. Redução de estímulos */}
        <button
          type="button"
          aria-label={
            motionReduced
              ? !reduceMotion
                ? "Movimento reduzido ativado pelo dispositivo"
                : "Desativar redução de estímulos; a preferência do dispositivo será respeitada"
              : "Reduzir estímulos (desativa animações e usa imagens estáticas)"
          }
          disabled={motionReduced && !reduceMotion}
          aria-pressed={motionReduced}
          aria-describedby="motion-description"
          title="Desativa animações, transições e substitui GIFs animados por sprites estáticos"
          onClick={() => update({ reduceMotion: !reduceMotion })}
          className={`v3-font-pixel inline-flex min-h-[36px] max-w-full cursor-pointer items-center gap-[6px] rounded-none border-2 border-v3-ink px-[8px] py-[4px] text-[min(0.75rem,3.4vw)] font-bold uppercase tracking-[0.04em] transition-colors sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[0.75rem] sm:tracking-[0.06em] ${
            motionReduced
              ? "bg-v3-green text-white"
              : "bg-v3-cream text-v3-ink hover:bg-v3-cream-2"
          }`}
        >
          <Sparkles className="size-[14px] shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {motionReduced ? "ESTÍMULOS: OFF" : "REDUZIR ESTÍMULOS"}
          </span>
          <span className="sm:hidden">
            {motionReduced ? "ESTIM: OFF" : "ESTÍM."}
          </span>
        </button>

        {/* 4. Restaurar padrões */}
        {isCustomized && (
          <button
            type="button"
            aria-label="Restaurar padrões originais de acessibilidade"
            title="Restaurar escala para 100%, animações ativas e alto contraste desativado"
            onClick={reset}
            className="v3-font-pixel inline-flex min-h-[36px] max-w-full cursor-pointer items-center justify-center gap-[4px] rounded-none border-2 border-v3-ink bg-v3-gold px-[8px] py-[4px] text-[min(0.75rem,3.4vw)] font-bold uppercase tracking-[0.04em] text-v3-ink hover:brightness-105 sm:gap-1 sm:px-2.5 sm:py-1 sm:text-[0.75rem] sm:tracking-[0.06em]"
          >
            <RotateCcw className="size-[13px] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">RESTAURAR</span>
          </button>
        )}

        <span id="motion-description" className="sr-only">
          Desativa animações, efeitos pulsantes, transições e substitui GIFs animados por imagens estáticas. Respeita também a preferência de movimento reduzido do sistema.
        </span>
      </div>
    </aside>
  );
}

export function AccessibilityLauncher() {
  const { toolbarCollapsed, setToolbarCollapsed } = useAccessibility();
  return (
    <button
      type="button"
      hidden={!toolbarCollapsed}
      data-accessibility-launcher
      aria-expanded={!toolbarCollapsed}
      aria-controls="accessibility-panel"
      onClick={() => setToolbarCollapsed(false)}
      className="accessibility-launcher v3-font-pixel inline-flex min-h-10 max-w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-none border-4 border-v3-ink bg-v3-cream px-3 py-1.5 text-[0.875rem] font-bold uppercase tracking-[0.08em] text-v3-ink v3-bevel-cream hover:bg-v3-cream-2"
    >
      <Accessibility className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">ACESSIBILIDADE</span>
    </button>
  );
}
