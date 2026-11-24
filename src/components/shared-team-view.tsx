"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Share2, ShieldAlert, Swords } from "lucide-react";
import Image from "@/components/accessible-image";
import { V3TopBar } from "@/components/v3-top-bar";
import { V3Panel } from "@/components/ui/8bit/v3-panel";
import { TypeChip } from "@/components/ui/8bit/type-chip";
import { Button } from "@/components/ui/8bit/button";
import { useToast } from "@/components/ui/retro-toast";
import { playRetroConfirmSound, playRetroSelectSound } from "@/features/audio/sound-effects";
import { teamCoverage, teamWeaknesses } from "@/features/engine/coverage";
import { ALL_TYPES } from "@/features/engine/typeChart";
import { getPokemonById, type Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { DEFAULT_SLIDERS, serializeShare } from "@/features/share/link";
import { copyTeamShareLink } from "@/features/share/share-client";
import { buildArenaImportPath, parseTeamShare } from "@/features/share/team-link";

function knownPokemon(id: number): boolean {
  return getPokemonById(id) !== undefined;
}

function pokemonFromIds(ids: readonly number[]): Pokemon[] {
  return ids.flatMap((id) => {
    const found = getPokemonById(id);
    return found ? [found] : [];
  });
}

function capitalize(name: string): string {
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : name;
}

export function SharedTeamView({ shareQuery }: { shareQuery: string }) {
  const toast = useToast();

  const parsed = parseTeamShare(shareQuery, knownPokemon);
  const members = pokemonFromIds(parsed.pokemonIds);
  const coverage = teamCoverage(members);
  const weaknesses = new Set(teamWeaknesses(members));

  const avgBst =
    members.length > 0
      ? Math.round(members.reduce((sum, pokemon) => sum + pokemon.bst, 0) / members.length)
      : 0;

  const arenaHref = buildArenaImportPath({
    pokemonIds: parsed.pokemonIds,
    name: parsed.name,
  });

  const analyzeHref = `/?${serializeShare({
    mode: members.length < 6 ? "complement" : "opponent",
    teamIds: parsed.pokemonIds,
    opponentIds: [],
    sliders: DEFAULT_SLIDERS,
    regions: [],
  })}`;

  return (
    <div className="flex min-h-full w-full min-w-0 flex-1 flex-col">
      <V3TopBar
        configSlot={
          <Link
            href="/"
            className="v3-font-pixel inline-flex min-h-10 items-center justify-center rounded-none border-4 border-v3-ink bg-v3-gold px-3.5 py-1.5 text-[0.8125rem] font-bold tracking-[0.08em] uppercase text-v3-ink v3-bevel-gold hover:bg-v3-gold/90 sm:text-[0.875rem]"
          >
            ABRIR POKESAD
          </Link>
        }
      />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        {parsed.warnings.length > 0 && (
          <div
            role="status"
            className="v3-caption flex items-start gap-2.5 rounded-none border-4 border-v3-ink bg-v3-gold px-4 py-3 text-v3-ink v3-bevel-gold"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-v3-ink" aria-hidden="true" />
            <p className="font-semibold leading-relaxed">{parsed.warnings.join(" ")}</p>
          </div>
        )}

        {!parsed.present || members.length === 0 ? (
          <V3Panel tone="cream" className="my-auto flex flex-col items-center gap-4 p-8 text-center">
            <Image
              src="/pokeball-pixel.svg"
              alt=""
              width={48}
              height={48}
              className="pixelated size-12 opacity-75"
            />
            <div className="space-y-2">
              <h1 className="v3-title-panel text-[1.125rem] text-v3-ink sm:text-[1.25rem]">
                Link de time inválido ou vazio
              </h1>
              <p className="v3-caption max-w-md text-v3-ink-2">
                Este link não contém nenhum Pokémon válido da Pokédex para exibir.
              </p>
            </div>
            <Link
              href="/"
              className="v3-font-pixel inline-flex min-h-11 items-center gap-2 rounded-none border-4 border-v3-ink bg-v3-gold px-5 py-2 text-[0.875rem] font-bold tracking-[0.08em] uppercase text-v3-ink v3-bevel-gold"
            >
              <span>Montar um time no PokeSAD</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </V3Panel>
        ) : (
          <>
            {/* Painel principal do time compartilhado */}
            <V3Panel
              tone="cream"
              headerTone="blue"
              headerTitle="TIME COMPARTILHADO"
              headerRight={
                <div className="flex flex-wrap items-center gap-2">
                  <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-gold px-2.5 py-0.5 text-[0.75rem] font-bold uppercase text-v3-ink">
                    {members.length}/6 POKÉMON
                  </span>
                  <span className="v3-font-mono rounded-none border-2 border-v3-ink bg-white px-2.5 py-0.5 text-[0.75rem] font-bold text-v3-ink">
                    BST MÉDIO {avgBst}
                  </span>
                </div>
              }
            >
              <div className="flex flex-col gap-4 p-4 sm:p-5">
                <div className="space-y-1">
                  <h1 className="v3-title-panel text-[1.25rem] text-v3-ink sm:text-[1.5rem]">
                    {parsed.name ?? "Time Pokémon"}
                  </h1>
                  <p className="v3-body text-[0.9375rem] text-v3-ink-2">
                    {members.map((pokemon) => capitalize(pokemon.name)).join(" · ")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href={arenaHref}
                    onClick={() => playRetroConfirmSound()}
                    className="v3-font-pixel inline-flex min-h-11 items-center gap-2 rounded-none border-4 border-v3-ink bg-v3-gold px-4 py-2 text-[0.875rem] font-bold tracking-[0.06em] uppercase text-v3-ink v3-bevel-gold transition-transform active:translate-y-0.5"
                  >
                    <span>ABRIR NA ARENA</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>

                  {members.length < 6 && (
                    <Link
                      href={analyzeHref}
                      onClick={() => playRetroSelectSound()}
                      className="v3-font-pixel inline-flex min-h-11 items-center gap-2 rounded-none border-4 border-v3-ink bg-v3-blue px-4 py-2 text-[0.875rem] font-bold tracking-[0.06em] uppercase text-white v3-bevel-blue transition-transform active:translate-y-0.5"
                    >
                      <Swords className="size-4" aria-hidden="true" />
                      <span>COMPLETAR TIME</span>
                    </Link>
                  )}

                  <Button
                    type="button"
                    v3Tone="cream"
                    size="sm"
                    onClick={() =>
                      void copyTeamShareLink(
                        { pokemonIds: parsed.pokemonIds, name: parsed.name },
                        toast,
                      )
                    }
                    className="min-h-11 px-4"
                  >
                    <Share2 className="size-4" aria-hidden="true" />
                    <span>COPIAR LINK</span>
                  </Button>
                </div>
              </div>
            </V3Panel>

            {/* Grade dos Pokémon do time */}
            <section
              aria-label="Integrantes do time"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {members.map((pokemon, index) => (
                <article
                  key={pokemon.id}
                  data-slot="v3-panel"
                  className="flex items-center gap-3.5 rounded-none border-4 border-v3-ink bg-v3-cream p-3.5 text-v3-ink v3-bevel-cream"
                >
                  <div className="flex size-20 shrink-0 items-center justify-center rounded-none border-2 border-v3-ink bg-white p-1.5">
                    <Image
                      src={pokemon.sprite}
                      alt={capitalize(pokemon.name)}
                      width={64}
                      height={64}
                      unoptimized
                      className="pixelated size-16 object-contain"
                    />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[0.75rem]">
                      <span className="v3-font-pixel font-bold uppercase text-v3-blue">
                        SLOT #{index + 1}
                      </span>
                      <span className="v3-font-mono font-semibold text-v3-ink-2">
                        #{String(pokemon.id).padStart(3, "0")}
                      </span>
                    </div>

                    <h2 className="v3-font-pixel truncate text-[1.0625rem] font-bold capitalize text-v3-ink">
                      {pokemon.name}
                    </h2>

                    <div className="flex flex-wrap gap-1">
                      {pokemon.types.map((type) => (
                        <TypeChip key={type} type={type} />
                      ))}
                    </div>

                    <p className="v3-font-mono text-[0.75rem] text-v3-ink-2">
                      BST <strong className="text-v3-ink">{pokemon.bst}</strong>
                    </p>
                  </div>
                </article>
              ))}

              {Array.from({ length: Math.max(0, 6 - members.length) }, (_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="v3-font-pixel flex min-h-24 items-center justify-center rounded-none border-2 border-dashed border-v3-cream/40 bg-v3-night-2/60 p-4 text-[0.8125rem] uppercase text-v3-cream/75"
                >
                  Vaga #{members.length + idx + 1} aberta
                </div>
              ))}
            </section>

            {/* Cobertura ofensiva e fraquezas críticas */}
            <V3Panel
              tone="cream"
              headerTone="night"
              headerTitle="ANÁLISE DO TIME"
              className="overflow-hidden"
            >
              <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 lg:grid-cols-2">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="v3-font-pixel flex items-center gap-1.5 text-[0.875rem] font-bold uppercase text-v3-ink">
                      <Swords className="size-4 text-v3-blue" aria-hidden="true" />
                      <span>COBERTURA OFENSIVA</span>
                    </h2>
                    <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-blue px-2 py-0.5 text-[0.75rem] font-bold text-white">
                      {coverage.covered.size}/18 TIPOS
                    </span>
                  </div>
                  <ul className="flex flex-wrap gap-1.5">
                    {ALL_TYPES.map((type) => {
                      const isCovered = coverage.covered.has(type);
                      const info = TYPE_COLORS[type];
                      return (
                        <li key={type}>
                          <span
                            className={`v3-font-pixel inline-flex items-center gap-1 rounded-none border-2 border-v3-ink px-2 py-0.5 text-[0.75rem] font-bold uppercase ${
                              isCovered && info
                                ? `${info.bg} ${info.text}`
                                : "border-v3-ink/35 bg-white text-v3-ink-2 opacity-60"
                            }`}
                          >
                            <span>{info?.label ?? type}</span>
                            <span aria-hidden="true">{isCovered ? "✓" : "✕"}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="v3-font-pixel flex items-center gap-1.5 text-[0.875rem] font-bold uppercase text-v3-ink">
                      <ShieldAlert className="size-4 text-v3-red" aria-hidden="true" />
                      <span>FRAQUEZAS CRÍTICAS</span>
                    </h2>
                    <span
                      className={`v3-font-pixel rounded-none border-2 border-v3-ink px-2 py-0.5 text-[0.75rem] font-bold text-white ${
                        weaknesses.size > 0 ? "bg-v3-red" : "bg-v3-green"
                      }`}
                    >
                      {weaknesses.size} {weaknesses.size === 1 ? "FRAQUEZA" : "FRAQUEZAS"}
                    </span>
                  </div>

                  {weaknesses.size === 0 ? (
                    <p className="v3-caption rounded-none border-2 border-v3-green bg-v3-green/15 p-3 font-semibold text-v3-ink">
                      Nenhuma fraqueza crítica descoberta neste time!
                    </p>
                  ) : (
                    <ul className="flex flex-wrap gap-1.5">
                      {Array.from(weaknesses).map((type) => (
                        <li key={type}>
                          <TypeChip type={type} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </V3Panel>
          </>
        )}
      </div>
    </div>
  );
}
