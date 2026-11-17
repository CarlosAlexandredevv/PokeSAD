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
      className="accessibility-toolbar flex shrink-0 items-center justify-between gap-1.5 border-b-2 border-foreground/30 bg-background/95 px-2 py-1 text-[0.5625rem] sm:text-[0.625rem] text-foreground sm:px-4 backdrop-blur-xs select-none"
    >
      {/* Link de salto de foco para usuários de leitor de tela / navegação por teclado */}

      <button type="button" data-accessibility-collapse aria-label="Recolher barra de acessibilidade" aria-controls="accessibility-panel" aria-expanded="true" onClick={() => setToolbarCollapsed(true)} className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center border border-foreground bg-background text-foreground" title="Recolher barra de acessibilidade">
        <ChevronUp aria-hidden="true" className="size-4" />
      </button>
      {/* Rótulo retrô discreto */}
      <div className="flex items-center gap-1.5">
        <span
          className="size-1.5 bg-foreground shrink-0 hidden sm:inline-block"
          aria-hidden="true"
        />
        <span className="retro text-[0.5rem] sm:text-[0.5625rem] font-bold text-muted-foreground uppercase tracking-wider">
          ACESSIBILIDADE
        </span>
      </div>

      {/* Controles de acessibilidade */}
      <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
        {/* 1. Alto Contraste (círculo meio preenchido estilo gov.br) */}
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
              ? "Desativar alto contraste (restaura o tema anterior)"
              : "Ativar alto contraste (fundo preto e texto branco)"
          }
          onClick={() => update({ highContrast: !highContrast })}
          className={`inline-flex items-center gap-1 border px-1.5 py-0.5 retro cursor-pointer transition-colors ${
            highContrast
              ? "border-white bg-white text-black font-bold shadow-xs"
              : "border-foreground/50 bg-background hover:bg-muted text-foreground"
          }`}
        >
          <GovBrContrastIcon className="size-3 sm:size-3.5 shrink-0" />
          <span className="hidden sm:inline">ALTO CONTRASTE</span>
          <span className="sm:hidden text-[0.5rem]">CONTRASTE</span>
        </button>

        {/* Separador visual retrô */}
        <span
          className="h-3 w-px bg-foreground/20 hidden xs:inline-block"
          aria-hidden="true"
        />

        {/* 2. Controle de escala de fonte (A- e A+) */}
        <div
          role="group"
          aria-label="Tamanho do texto"
          className="inline-flex items-center border border-foreground/50 bg-background overflow-hidden"
        >
          <button
            type="button"
            aria-label="Diminuir tamanho do texto"
            disabled={textScale <= 100}
            onClick={() => update({ textScale: Math.max(100, textScale - 25) })}
            className="px-1.5 py-0.5 retro cursor-pointer hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed border-r border-foreground/30 font-bold"
            title="Diminuir tamanho do texto (passos de 25%)"
          >
            A−
          </button>
          <output
            aria-live="polite"
            aria-label={`Tamanho do texto: ${textScale}%`}
            className="px-1 text-[0.5rem] sm:text-[0.5625rem] font-mono tabular-nums text-foreground min-w-[2.2rem] text-center"
          >
            {textScale}%
          </output>
          <button
            type="button"
            aria-label="Aumentar tamanho do texto"
            disabled={textScale >= 200}
            onClick={() => update({ textScale: Math.min(200, textScale + 25) })}
            className="px-1.5 py-0.5 retro cursor-pointer hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed border-l border-foreground/30 font-bold"
            title="Aumentar tamanho do texto (até 200%)"
          >
            A+
          </button>
        </div>

        {/* Separador visual retrô */}
        <span
          className="h-3 w-px bg-foreground/20 hidden xs:inline-block"
          aria-hidden="true"
        />

        {/* 3. Redução de estímulos (animações e GIFs) */}
        <button
          type="button"
          aria-label={
            motionReduced
              ? (!reduceMotion ? "Movimento reduzido ativado pelo dispositivo" : "Desativar redução de estímulos; a preferência do dispositivo será respeitada")
              : "Reduzir estímulos (desativa animações e usa imagens estáticas)"
          }
          disabled={motionReduced && !reduceMotion}
          aria-pressed={motionReduced}
          aria-describedby="motion-description"
          title="Desativa animações, transições e substitui GIFs animados por sprites estáticos"
          onClick={() => update({ reduceMotion: !reduceMotion })}
          className={`inline-flex items-center gap-1 border px-1.5 py-0.5 retro cursor-pointer transition-colors ${
            motionReduced
              ? "border-emerald-500 bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 font-bold"
              : "border-foreground/50 bg-background hover:bg-muted text-foreground"
          }`}
        >
          <Sparkles className="size-3 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {motionReduced ? "ESTIMULOS: OFF" : "REDUZIR ESTIMULOS"}
          </span>
          <span className="sm:hidden text-[0.5rem]">
            {motionReduced ? "ESTIM: OFF" : "ESTIM."}
          </span>
        </button>

        {/* 4. Restaurar padrões (exibido apenas se houve personalização) */}
        {isCustomized && (
          <button
            type="button"
            aria-label="Restaurar padrões originais de acessibilidade"
            title="Restaurar escala para 100%, animações ativas e alto contraste desativado"
            onClick={reset}
            className="inline-flex items-center gap-0.5 border border-foreground/40 bg-background hover:bg-muted px-1.5 py-0.5 retro text-[0.5rem] sm:text-[0.5625rem] text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="size-2.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">RESTAURAR</span>
          </button>
        )}

        {/* Descrição técnica acessível (sem promessas indevidas de garantia médica) */}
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
    <button type="button" hidden={!toolbarCollapsed} data-accessibility-launcher aria-expanded={!toolbarCollapsed} aria-controls="accessibility-panel" onClick={() => setToolbarCollapsed(false)} className="accessibility-launcher inline-flex max-w-full min-w-0 min-h-10 items-center justify-center gap-2 border-2 border-border bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer">
      <Accessibility className="size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">ACESSIBILIDADE</span>
    </button>
  );
}
