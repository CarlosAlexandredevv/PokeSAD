import { TypeChip } from "@/components/ui/8bit/type-chip";
import type { CandidateImpact } from "@/features/engine/recommend";
import { cn } from "@/lib/utils";

function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

function formatMultiplier(mult: number): string {
  return `${mult.toString().replace(".", ",")}x`;
}

type ImpactBadgeTone = "green" | "blue" | "red" | "neutral";

const TONE_CLASSES: Record<ImpactBadgeTone, string> = {
  green: "border-v3-green bg-white text-v3-green",
  blue: "border-v3-blue bg-v3-blue-soft/45 text-v3-blue",
  red: "border-v3-red bg-v3-red-soft/55 text-v3-red",
  neutral: "border-v3-ink-2/60 bg-v3-cream-2/60 text-v3-ink-2",
};

function ImpactPill({
  tone,
  children,
  className,
  dataSlot = "impact-badge",
}: {
  tone: ImpactBadgeTone;
  children: React.ReactNode;
  className?: string;
  dataSlot?: string;
}) {
  return (
    <span
      data-slot={dataSlot}
      className={cn(
        "v3-font-mono inline-flex items-center gap-1 rounded-none border-2 px-1.5 py-0.5 text-[0.75rem] leading-tight font-bold uppercase tabular-nums",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Selo compacto de variação de pontuação do time em uma troca (ex.: ▲ +4,2 PTS).
 * Toda cor semântica vem acompanhada de símbolo e rótulo textual.
 */
export function ScoreDeltaBadge({
  delta,
  className,
}: {
  delta: number;
  className?: string;
}) {
  const displayDelta = Math.round(delta * 10) / 10 || 0;
  const formatted = Math.abs(displayDelta).toFixed(1).replace(".", ",");
  const tone: ImpactBadgeTone =
    displayDelta > 0 ? "green" : displayDelta < 0 ? "red" : "neutral";
  const label =
    displayDelta > 0
      ? `▲ +${formatted} PTS`
      : displayDelta < 0
        ? `▼ -${formatted} PTS`
        : "= 0,0 PTS";

  return (
    <ImpactPill tone={tone} dataSlot="score-delta-badge" className={className}>
      {label}
    </ImpactPill>
  );
}

/**
 * Selos compactos de impacto do candidato (visíveis em cards recolhidos e expandidos).
 * Toda cor semântica vem acompanhada de símbolo e rótulo textual.
 */
export function CandidateImpactBadges({
  impact,
  className,
}: {
  impact: CandidateImpact;
  className?: string;
}) {
  if (impact.mode === "opponent") {
    if (impact.totalOpponents === 0) return null;

    const offenseLabel =
      impact.opponentsHitSuperEffective > 0
        ? impact.totalOpponents === 1
          ? `▲ ${formatMultiplier(impact.bestMultiplier)} SUPER-EFETIVO`
          : `▲ ${formatMultiplier(impact.bestMultiplier)} · ${impact.opponentsHitSuperEffective}/${impact.totalOpponents} ALVOS`
        : "= SEM SUPER-EFETIVO";

    return (
      <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
        <ImpactPill tone={impact.opponentsHitSuperEffective > 0 ? "blue" : "neutral"}>
          {offenseLabel}
        </ImpactPill>

        {impact.immunities.length > 0 && (
          <ImpactPill tone="green">
            ★ IMUNE 0x ({impact.immunities.length})
          </ImpactPill>
        )}

        {impact.resistances.length > 0 && (
          <ImpactPill tone="green">
            ◈ RESISTE ({impact.resistances.length}{" "}
            {pluralize(impact.resistances.length, "TIPO", "TIPOS")})
          </ImpactPill>
        )}
      </div>
    );
  }

  const hasLost = impact.lostCoverage.length > 0;

  const coverageTone: ImpactBadgeTone =
    impact.totalUncoveredBefore === 0 && !hasLost
      ? "green"
      : impact.newlyCovered.length > 0
        ? impact.coveredAfter >= impact.coveredBefore
          ? "green"
          : "neutral"
        : hasLost
          ? "red"
          : "neutral";

  const coverageLabel =
    impact.totalUncoveredBefore === 0 && !hasLost
      ? "✓ 18/18 COBERTOS"
      : impact.newlyCovered.length > 0
        ? `▲ +${impact.newlyCovered.length} ${pluralize(impact.newlyCovered.length, "COBERTO", "COBERTOS")} (${impact.coveredBefore}→${impact.coveredAfter}/18)`
        : hasLost
          ? `▼ -${impact.lostCoverage.length} ${pluralize(impact.lostCoverage.length, "COBERTURA", "COBERTURAS")} (${impact.coveredBefore}→${impact.coveredAfter}/18)`
          : `= 0 NOVOS (${impact.coveredBefore}/18)`;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <ImpactPill tone={coverageTone}>{coverageLabel}</ImpactPill>

      {impact.newlyCovered.length > 0 && hasLost && (
        <ImpactPill tone="red">
          ▼ -{impact.lostCoverage.length}{" "}
          {pluralize(impact.lostCoverage.length, "PERDIDO", "PERDIDOS")}
        </ImpactPill>
      )}

      {impact.resolvedWeaknesses.length > 0 ? (
        <ImpactPill tone="green">
          ▼ -{impact.resolvedWeaknesses.length}{" "}
          {pluralize(impact.resolvedWeaknesses.length, "FRAQUEZA", "FRAQUEZAS")}
        </ImpactPill>
      ) : impact.resistedWeaknesses.length > 0 ? (
        <ImpactPill tone="blue">
          ◈ ATENUA {impact.resistedWeaknesses.length}{" "}
          {pluralize(impact.resistedWeaknesses.length, "FRAQ.", "FRAQ.")}
        </ImpactPill>
      ) : null}

      {impact.allySize > 0 && impact.addedWeaknesses.length > 0 && (
        <ImpactPill tone="red">
          ▲ +{impact.addedWeaknesses.length}{" "}
          {pluralize(impact.addedWeaknesses.length, "FRAQUEZA", "FRAQUEZAS")}
        </ImpactPill>
      )}
    </div>
  );
}

/**
 * Detalhamento por tipo do impacto (exibido na área expandida do card).
 */
export function CandidateImpactDetails({
  impact,
}: {
  impact: CandidateImpact;
}) {
  if (impact.mode === "opponent") {
    if (impact.immunities.length === 0 && impact.resistances.length === 0) {
      return null;
    }

    return (
      <div className="flex flex-col gap-2 rounded-none border-2 border-v3-ink bg-v3-cream-2/55 p-3">
        {impact.immunities.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-green">
              ★ IMUNE (0x):
            </span>
            {impact.immunities.map((type) => (
              <TypeChip key={type} type={type} />
            ))}
          </div>
        )}

        {impact.resistances.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-blue">
              ◈ RESISTE A:
            </span>
            {impact.resistances.map((type) => (
              <TypeChip key={type} type={type} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const showAdded = impact.allySize > 0 && impact.addedWeaknesses.length > 0;
  const showLost = impact.lostCoverage.length > 0;
  const hasAnyDetail =
    impact.newlyCovered.length > 0 ||
    showLost ||
    impact.resolvedWeaknesses.length > 0 ||
    impact.resistedWeaknesses.length > 0 ||
    showAdded;

  if (!hasAnyDetail) return null;

  return (
    <div className="flex flex-col gap-2 rounded-none border-2 border-v3-ink bg-v3-cream-2/55 p-3">
      {impact.newlyCovered.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-green">
            ▲ NOVOS COBERTOS:
          </span>
          {impact.newlyCovered.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </div>
      )}

      {showLost && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-red">
            ▼ PERDE COBERTURA:
          </span>
          {impact.lostCoverage.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </div>
      )}

      {impact.resolvedWeaknesses.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-green">
            ▼ FRAQUEZAS RESOLVIDAS:
          </span>
          {impact.resolvedWeaknesses.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </div>
      ) : impact.resistedWeaknesses.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-blue">
            ◈ FRAQUEZAS ATENUADAS:
          </span>
          {impact.resistedWeaknesses.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </div>
      ) : null}

      {showAdded && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="v3-font-pixel text-[0.75rem] font-bold tracking-[0.06em] uppercase text-v3-red">
            ▲ NOVAS FRAQUEZAS:
          </span>
          {impact.addedWeaknesses.map((type) => (
            <TypeChip key={type} type={type} />
          ))}
        </div>
      )}
    </div>
  );
}
