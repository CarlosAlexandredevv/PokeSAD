"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type UIEvent } from "react";
import Image from "next/image";
import { Search, X } from "lucide-react";
import { filterByRegions, type RegionId } from "@/features/pokemon/generations";
import { getPokemonById, POKEMON_POOL, type Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { RegionFilter } from "@/components/region-filter";
import { playRetroHopSound, playRetroSelectSound } from "@/features/audio/sound-effects";

const PAGE = 40;

type BoxPcProps = {
  isOpen: boolean;
  onClose: () => void;
  boxIds: number[];
  onToggle: (id: number) => void | Promise<void>;
};

export function BoxPc({ isOpen, onClose, boxIds, onToggle }: BoxPcProps) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [regions, setRegions] = useState<RegionId[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [busyId, setBusyId] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const scope = isOpen ? `${query}|${selectedType ?? ""}|${regions.join(",")}` : "";
  const [scopeKey, setScopeKey] = useState(scope);
  if (scopeKey !== scope) {
    setScopeKey(scope);
    setVisibleCount(PAGE);
  }

  const owned = useMemo(() => {
    const list: Pokemon[] = [];
    for (let i = boxIds.length - 1; i >= 0; i--) {
      const pokemon = getPokemonById(boxIds[i]);
      if (pokemon) list.push(pokemon);
    }
    return list;
  }, [boxIds]);

  const ownedSet = useMemo(() => new Set(boxIds), [boxIds]);

  const filtered = useMemo(() => {
    let list = POKEMON_POOL;
    const clean = query.trim().toLowerCase();
    if (clean) {
      if (/^\d+$/.test(clean)) {
        const id = parseInt(clean, 10);
        list = list.filter((pokemon) => pokemon.id === id);
      } else {
        list = list.filter(
          (pokemon) =>
            pokemon.name.toLowerCase().includes(clean) ||
            pokemon.types.some((type) => type.toLowerCase().includes(clean)),
        );
      }
    }
    if (selectedType) {
      list = list.filter((pokemon) => pokemon.types.includes(selectedType));
    }
    return filterByRegions(list, regions);
  }, [query, selectedType, regions]);

  const shown = filtered.slice(0, visibleCount);

  useLayoutEffect(() => {
    listRef.current?.scrollTo(0, 0);
  }, [scope]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  function loadMore(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (visibleCount >= filtered.length) return;
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 240) return;
    setVisibleCount((count) => Math.min(count + PAGE, filtered.length));
  }

  async function toggle(id: number) {
    if (busyId !== null) return;
    playRetroHopSound();
    setBusyId(id);
    try {
      await onToggle(id);
    } finally {
      setBusyId(null);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-0 backdrop-blur-sm animate-in fade-in sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="box-pc-title"
        className="flex h-[96vh] w-full max-w-5xl flex-col overflow-hidden border-4 border-[#7eb6ea] bg-[#0b1d36] shadow-2xl sm:h-[88vh] sm:max-h-[860px]"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b-4 border-[#7eb6ea] px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 bg-[#f0c14a]" aria-hidden />
            <h2 id="box-pc-title" className="truncate text-[11px] text-[#e8f4ff] retro sm:text-sm">
              PC
            </h2>
            <span className="border border-[#e8f4ff] px-1.5 text-[8px] text-[#e8f4ff] retro">
              {boxIds.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onClose();
            }}
            className="shrink-0 cursor-pointer border-2 border-[#e8f4ff] p-1.5 text-[#e8f4ff] hover:bg-[#16325c]"
            aria-label="Fechar PC"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:grid-cols-2 md:grid-rows-1">
          <section className="flex min-h-0 min-w-0 flex-col border-b-4 border-[#7eb6ea] bg-card text-foreground md:border-b-0 md:border-r-4">
            <div className="flex shrink-0 items-baseline justify-between gap-2 border-b border-foreground/20 px-3 py-2">
              <h3 className="text-[10px] retro">Box</h3>
              <p className="text-[8px] text-muted-foreground retro">Clique para tirar</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(rgba(126,182,234,0.18)_1px,transparent_1px),linear-gradient(90deg,rgba(126,182,234,0.18)_1px,transparent_1px)] bg-size-[20px_20px] p-2">
              {owned.length === 0 ? (
                <p className="px-2 py-8 text-center text-[10px] leading-relaxed text-muted-foreground retro">
                  A box está vazia. Pesquise na outra parte e clique para guardar.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                  {owned.map((pokemon) => (
                    <PokemonSlot
                      key={pokemon.id}
                      pokemon={pokemon}
                      busy={busyId === pokemon.id}
                      disabled={busyId !== null}
                      actionLabel={`Tirar ${pokemon.name} da box`}
                      onClick={() => void toggle(pokemon.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="flex min-h-0 min-w-0 flex-col bg-card text-foreground">
            <div className="flex shrink-0 items-baseline justify-between gap-2 border-b border-foreground/20 px-3 py-2">
              <h3 className="text-[10px] retro">Pesquisar</h3>
              <p className="text-[8px] text-muted-foreground retro">Clique para guardar</p>
            </div>
            <div ref={listRef} onScroll={loadMore} className="min-h-0 flex-1 overflow-y-auto">
              <div className="px-3 pt-2 pb-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Nome, número ou tipo"
                    autoFocus
                    className="w-full border-2 border-foreground bg-background py-2 pr-16 pl-8 text-[10px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground retro"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[8px] text-muted-foreground retro hover:text-foreground"
                    >
                      Limpar
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="flex flex-col gap-2 px-3">
              <div className="flex flex-wrap items-center gap-1.5 text-[8px] sm:text-[9px] retro">
                <span className="shrink-0 text-muted-foreground">Tipo</span>
                <button
                  type="button"
                  onClick={() => {
                    playRetroSelectSound();
                    setSelectedType(null);
                  }}
                  className={`shrink-0 cursor-pointer border-2 px-2 py-1 uppercase ${
                    selectedType === null
                      ? "border-foreground bg-foreground font-bold text-background"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Todos
                </button>
                {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => {
                      playRetroSelectSound();
                      setSelectedType(selectedType === typeKey ? null : typeKey);
                    }}
                    className={`shrink-0 cursor-pointer border-2 px-2 py-1 uppercase ${
                      selectedType === typeKey
                        ? `${cfg.bg} ${cfg.text} ${cfg.border} font-bold`
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
              <RegionFilter selected={regions} onChange={setRegions} />
              </div>
            <div className="p-2">
              {filtered.length === 0 ? (
                <p className="px-2 py-8 text-center text-[10px] text-muted-foreground retro">
                  Nenhum Pokémon encontrado.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {shown.map((pokemon) => {
                    const stored = ownedSet.has(pokemon.id);
                    return (
                      <PokemonSlot
                        key={pokemon.id}
                        pokemon={pokemon}
                        stored={stored}
                        busy={busyId === pokemon.id}
                        disabled={busyId !== null}
                        actionLabel={
                          stored
                            ? `Tirar ${pokemon.name} da box`
                            : `Guardar ${pokemon.name} na box`
                        }
                        onClick={() => void toggle(pokemon.id)}
                      />
                    );
                  })}
                </div>
              )}
            </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function PokemonSlot({
  pokemon,
  stored = false,
  busy,
  disabled,
  actionLabel,
  onClick,
}: {
  pokemon: Pokemon;
  stored?: boolean;
  busy: boolean;
  disabled: boolean;
  actionLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={actionLabel}
      className={`relative flex cursor-pointer flex-col items-center gap-1 border-2 bg-background p-1.5 text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground disabled:cursor-wait ${
        stored ? "border-foreground" : "border-foreground/35"
      } ${busy ? "opacity-60" : ""}`}
    >
      {stored ? (
        <span className="absolute top-1 right-1 bg-foreground px-1 text-[7px] text-background retro">
          Na box
        </span>
      ) : null}
      <span className="w-full text-left text-[7px] text-muted-foreground retro">
        #{String(pokemon.id).padStart(3, "0")}
      </span>
      <span className="flex size-12 items-center justify-center sm:size-14">
        <Image
          src={pokemon.sprite}
          alt=""
          width={56}
          height={56}
          unoptimized
          loading="lazy"
          className="pixelated size-full object-contain"
        />
      </span>
      <span className="w-full truncate text-center text-[8px] capitalize retro sm:text-[9px]">
        {pokemon.name}
      </span>
      <span className="flex w-full flex-wrap justify-center gap-1">
        {pokemon.types.map((type) => {
          const info = TYPE_COLORS[type] ?? { bg: "bg-zinc-600", text: "text-white", label: type };
          return (
            <span
              key={type}
              className={`inline-block px-1 pt-1 pb-1.5 text-[7px] leading-none uppercase retro sm:text-[8px] ${info.bg} ${info.text}`}
            >
              {info.label}
            </span>
          );
        })}
      </span>
    </button>
  );
}
