import * as React from "react";
import { cn } from "@/lib/utils";

export type V3PanelTone = "cream" | "night" | "blue" | "red" | "green" | "gold";

const BODY_TONE_CLASS: Record<V3PanelTone, string> = {
  cream: "bg-v3-cream text-v3-ink v3-bevel-cream",
  night: "bg-v3-night-2 text-v3-cream v3-bevel-night",
  blue: "bg-v3-cream text-v3-ink v3-bevel-cream",
  red: "bg-v3-cream text-v3-ink v3-bevel-cream",
  green: "bg-v3-cream text-v3-ink v3-bevel-cream",
  gold: "bg-v3-cream text-v3-ink v3-bevel-cream",
};

const HEADER_TONE_CLASS: Record<V3PanelTone, string> = {
  cream: "bg-v3-cream-2 text-v3-ink border-b-4 border-v3-ink",
  night: "bg-v3-night text-v3-cream border-b-4 border-v3-ink",
  blue: "bg-v3-blue text-white border-b-4 border-v3-ink",
  red: "bg-v3-red text-white border-b-4 border-v3-ink",
  green: "bg-v3-green text-white border-b-4 border-v3-ink",
  gold: "bg-v3-gold text-v3-ink border-b-4 border-v3-ink",
};

export interface V3PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: V3PanelTone;
  headerTitle?: React.ReactNode;
  headerMeta?: React.ReactNode;
  headerRight?: React.ReactNode;
  headerTone?: V3PanelTone;
}

/**
 * Painel estrutural do Design System 8-bit v3.
 * Moldura sólida de 4px (#0A0A1C), raio zero, bisel interno e cabeçalho semântico opcional.
 */
export function V3Panel({
  tone = "cream",
  headerTitle,
  headerMeta,
  headerRight,
  headerTone,
  className,
  children,
  ...props
}: V3PanelProps) {
  const effectiveHeaderTone = headerTone ?? tone;
  const hasHeader = Boolean(headerTitle || headerMeta || headerRight);

  return (
    <section
      data-slot="v3-panel"
      data-tone={tone}
      className={cn(
        "border-4 border-v3-ink rounded-none",
        BODY_TONE_CLASS[tone],
        className,
      )}
      {...props}
    >
      {hasHeader && (
        <header
          data-slot="panel-header"
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 px-4 py-2.5",
            HEADER_TONE_CLASS[effectiveHeaderTone],
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {headerTitle && (
              <h2 className="v3-title-panel min-w-0 text-[min(1.125rem,6vw)] sm:text-[min(1.25rem,6vw)] [overflow-wrap:anywhere]">
                {headerTitle}
              </h2>
            )}
            {headerMeta}
          </div>
          {headerRight && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{headerRight}</div>
          )}
        </header>
      )}
      {children}
    </section>
  );
}
