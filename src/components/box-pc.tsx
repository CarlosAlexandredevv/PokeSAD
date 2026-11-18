"use client";

import { useModalFocus } from "@/hooks/use-modal-focus";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import Image from "@/components/accessible-image";
import { Search, X } from "lucide-react";
import { getPokemonById, type Pokemon } from "@/features/pokemon/pool";
import { TYPE_COLORS } from "@/features/pokemon/types";
import { RegionFilter } from "@/components/region-filter";
import {
  playRetroHopSound,
  playRetroSelectSound,
} from "@/features/audio/sound-effects";
import {
  usePokemonFilter,
  DEFAULT_POKEMON_PAGE_SIZE,
} from "@/features/pokemon/use-pokemon-filter";

const PAGE = DEFAULT_POKEMON_PAGE_SIZE;
const DRAG_THRESHOLD = 6;

type DropZone = "box" | "search";

type DragCard = {
  id: number;
  from: DropZone;
  name: string;
  sprite: string;
  x: number;
  y: number;
};

type BoxPcProps = {
  isOpen: boolean;
  onClose: () => void;
  boxIds: number[];
  onToggle: (id: number) => void | Promise<void>;
};

export function BoxPc({ isOpen, onClose, boxIds, onToggle }: BoxPcProps) {
  const modalRef = useModalFocus<HTMLDivElement>(isOpen, onClose);
  const {
    query,
    setQuery,
    selectedType,
    setSelectedType,
    regions,
    setRegions,
    listRef,
    filtered,
    shown,
    loadMore,
  } = usePokemonFilter({ isOpen, pageSize: PAGE });
  const [drag, setDrag] = useState<DragCard | null>(null);
  const [dragOver, setDragOver] = useState<DropZone | null>(null);
  const pendingRef = useRef<
    (DragCard & { pointerId: number; originX: number; originY: number }) | null
  >(null);
  const dragLive = useRef<DragCard | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<DropZone | null>(null);
  const draggedRef = useRef(false);
  const ownedSetRef = useRef<Set<number>>(new Set());
  const toggleRef = useRef<(id: number) => void>(() => {});

  const owned = useMemo(() => {
    const list: Pokemon[] = [];
    for (let i = boxIds.length - 1; i >= 0; i--) {
      const pokemon = getPokemonById(boxIds[i]);
      if (pokemon) list.push(pokemon);
    }
    return list;
  }, [boxIds]);

  const ownedSet = useMemo(() => new Set(boxIds), [boxIds]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  function toggle(id: number) {
    playRetroHopSound();
    void onToggle(id);
  }

  useLayoutEffect(() => {
    ownedSetRef.current = ownedSet;
    toggleRef.current = toggle;
  });

  useEffect(() => {
    function zoneAt(x: number, y: number): DropZone | null {
      const zone = document
        .elementFromPoint(x, y)
        ?.closest("[data-drop]")
        ?.getAttribute("data-drop");
      return zone === "box" || zone === "search" ? zone : null;
    }

    function move(event: PointerEvent) {
      const pending = pendingRef.current;
      if (!pending || event.pointerId !== pending.pointerId) return;
      const dx = event.clientX - pending.originX;
      const dy = event.clientY - pending.originY;
      if (
        !dragLive.current &&
        dx * dx + dy * dy < DRAG_THRESHOLD * DRAG_THRESHOLD
      ) {
        return;
      }
      event.preventDefault();
      const next: DragCard = {
        id: pending.id,
        from: pending.from,
        name: pending.name,
        sprite: pending.sprite,
        x: event.clientX,
        y: event.clientY,
      };
      if (!dragLive.current) {
        dragLive.current = next;
        document.body.style.cursor = "grabbing";
        setDrag(next);
      } else {
        dragLive.current = next;
        if (ghostRef.current) {
          ghostRef.current.style.left = `${event.clientX}px`;
          ghostRef.current.style.top = `${event.clientY}px`;
        }
      }
      const zone = zoneAt(event.clientX, event.clientY);
      const valid = zone && zone !== pending.from ? zone : null;
      if (overRef.current !== valid) {
        overRef.current = valid;
        setDragOver(valid);
      }
    }

    function up(event: PointerEvent) {
      const pending = pendingRef.current;
      if (!pending || event.pointerId !== pending.pointerId) return;
      const active = dragLive.current;
      pendingRef.current = null;
      dragLive.current = null;
      overRef.current = null;
      document.body.style.cursor = "";
      setDrag(null);
      setDragOver(null);
      if (!active) return;
      draggedRef.current = true;
      window.setTimeout(() => {
        draggedRef.current = false;
      }, 0);
      const zone = zoneAt(event.clientX, event.clientY);
      if (!zone || zone === pending.from) return;
      const stored = ownedSetRef.current.has(pending.id);
      if (zone === "box" && !stored) void toggleRef.current(pending.id);
      if (zone === "search" && stored) void toggleRef.current(pending.id);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  function pressSlot(
    event: ReactPointerEvent<HTMLButtonElement>,
    pokemon: Pokemon,
    from: DropZone,
  ) {
    if (event.button !== 0) return;
    pendingRef.current = {
      pointerId: event.pointerId,
      id: pokemon.id,
      from,
      name: pokemon.name,
      sprite: pokemon.sprite,
      originX: event.clientX,
      originY: event.clientY,
      x: event.clientX,
      y: event.clientY,
    };
  }

  function ignoreDragClick() {
    if (!draggedRef.current) return false;
    draggedRef.current = false;
    return true;
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-[#1A1F36]/80 p-2 backdrop-blur-xs animate-in fade-in sm:items-center sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="box-pc-title"
        onClick={(event) => event.stopPropagation()}
        className="flex h-full max-h-[880px] min-h-0 w-full max-w-5xl flex-col overflow-hidden border-4 border-foreground bg-card text-card-foreground shadow-[8px_8px_0_rgba(0,0,0,0.45)] sm:h-[88vh]"
      >
        {/* Top Blue Header Bar (Page 5) */}
        <header
          data-slot="pc-header"
          className="flex shrink-0 items-center justify-between gap-4 border-b-4 border-foreground bg-[#0B5FD0] px-4 py-3.5 text-white sm:px-6 sm:py-4"
        >
          <div className="min-w-0">
            <h2
              id="box-pc-title"
              className="truncate text-sm font-bold retro text-white sm:text-base"
            >
              Poké PC
            </h2>
            <p className="mt-1 text-xs leading-snug text-white/90">
              Guarde Pokémon na box para montar o time mais rápido.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              playRetroSelectSound();
              onClose();
            }}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center border-2 border-[#1A1F36] bg-white text-[#1A1F36] shadow-xs transition-colors hover:bg-[#FFC93C]"
            aria-label="Fechar Poké PC"
          >
            <X className="size-4" />
          </button>
        </header>

        {/* Two-Column Body: Box (Left) + Pesquisar (Right) */}
        <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4 p-3 sm:p-5 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] md:grid-rows-1">
          {/* Left: Box */}
          <section
            data-drop="box"
            className={`flex min-h-0 min-w-0 flex-col border-2 border-border bg-background/60 p-3 transition-shadow sm:p-4 ${
              dragOver === "box" ? "ring-2 ring-[#0B5FD0] ring-inset" : ""
            }`}
          >
            <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold retro text-foreground sm:text-sm">
                  Box
                </h3>
                <span className="inline-flex min-w-6 items-center justify-center border border-foreground bg-foreground px-2 py-0.5 text-[0.5625rem] font-bold retro text-background">
                  {boxIds.length}
                </span>
              </div>
              <p className="text-[0.5rem] retro text-muted-foreground sm:text-[0.5625rem]">
                Arraste para tirar
              </p>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {owned.length === 0 ? (
                <p className="border-2 border-dashed border-border px-3 py-10 text-center text-[0.625rem] leading-relaxed retro text-muted-foreground">
                  A box está vazia. Clique ou arraste um Pokémon da pesquisa para guardar.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {owned.map((pokemon) => (
                    <PokemonSlot
                      key={pokemon.id}
                      pokemon={pokemon}
                      actionLabel={`Tirar ${pokemon.name} da box`}
                      lifting={drag?.id === pokemon.id && drag.from === "box"}
                      onClick={() => void toggle(pokemon.id)}
                      onPointerDown={(event) => pressSlot(event, pokemon, "box")}
                      ignoreDragClick={ignoreDragClick}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Right: Pesquisar */}
          <section
            data-drop="search"
            className={`flex min-h-0 min-w-0 flex-col border-2 border-border bg-muted/45 p-3 transition-shadow sm:p-4 ${
              dragOver === "search" ? "ring-2 ring-[#0B5FD0] ring-inset" : ""
            }`}
          >
            <div className="mb-3 flex shrink-0 items-baseline justify-between gap-2">
              <h3 className="text-xs font-bold retro text-foreground sm:text-sm">
                Pesquisar
              </h3>
              <p className="text-[0.5rem] retro text-muted-foreground sm:text-[0.5625rem]">
                Arraste para guardar
              </p>
            </div>

            <div
              ref={listRef}
              onScroll={loadMore}
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1"
            >
              {/* Search Input */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="box-pc-search"
                  className="text-[0.5625rem] font-bold retro text-foreground"
                >
                  Buscar
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="box-pc-search"
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Nome, número ou tipo"
                    autoFocus
                    className="w-full border-2 border-foreground bg-background py-2.5 pr-16 pl-9 text-[0.625rem] text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground retro"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[0.5rem] retro text-muted-foreground hover:text-foreground"
                    >
                      Limpar
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Type Filter */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[0.5625rem] font-bold retro text-foreground">
                  Tipo
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[0.5rem] retro sm:text-[0.5625rem]">
                  <button
                    type="button"
                    aria-pressed={selectedType === null}
                    onClick={() => {
                      playRetroSelectSound();
                      setSelectedType(null);
                    }}
                    className={`min-h-8 shrink-0 cursor-pointer border-2 px-2.5 py-1 ${
                      selectedType === null
                        ? "border-foreground bg-foreground font-bold text-background"
                        : "border-border bg-background text-foreground hover:border-foreground"
                    }`}
                  >
                    Todos
                  </button>
                  {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
                    <button
                      key={typeKey}
                      type="button"
                      aria-pressed={selectedType === typeKey}
                      onClick={() => {
                        playRetroSelectSound();
                        setSelectedType(
                          selectedType === typeKey ? null : typeKey,
                        );
                      }}
                      className={`min-h-8 shrink-0 cursor-pointer border-2 px-2.5 py-1 ${
                        selectedType === typeKey
                          ? `${cfg.bg} ${cfg.text} ${cfg.border} font-bold`
                          : "border-border bg-background text-foreground hover:border-foreground"
                      }`}
                    >
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Region Filter */}
              <RegionFilter selected={regions} onChange={setRegions} />

              {/* Search Results Grid */}
              <div className="pt-1">
                {filtered.length === 0 ? (
                  <p className="border-2 border-dashed border-border px-2 py-8 text-center text-[0.625rem] retro text-muted-foreground">
                    Nenhum Pokémon encontrado.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {shown.map((pokemon) => {
                      const stored = ownedSet.has(pokemon.id);
                      return (
                        <PokemonSlot
                          key={pokemon.id}
                          pokemon={pokemon}
                          stored={stored}
                          actionLabel={
                            stored
                              ? `Tirar ${pokemon.name} da box`
                              : `Guardar ${pokemon.name} na box`
                          }
                          lifting={
                            drag?.id === pokemon.id && drag.from === "search"
                          }
                          onClick={() => void toggle(pokemon.id)}
                          onPointerDown={(event) =>
                            pressSlot(event, pokemon, "search")
                          }
                          ignoreDragClick={ignoreDragClick}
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

      {drag
        ? createPortal(
            <div
              ref={ghostRef}
              className="pointer-events-none fixed z-[80] flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 border-2 border-foreground bg-card p-2 text-card-foreground shadow-[4px_4px_0_rgba(0,0,0,0.45)]"
              style={{ left: drag.x, top: drag.y }}
            >
              <Image
                src={drag.sprite}
                alt=""
                width={56}
                height={56}
                unoptimized
                draggable={false}
                className="pointer-events-none pixelated size-12 object-contain"
              />
              <span className="w-full truncate text-center text-[0.5rem] capitalize retro">
                {drag.name}
              </span>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function PokemonSlot({
  pokemon,
  stored = false,
  lifting = false,
  actionLabel,
  onClick,
  onPointerDown,
  ignoreDragClick,
}: {
  pokemon: Pokemon;
  stored?: boolean;
  lifting?: boolean;
  actionLabel: string;
  onClick: () => void;
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  ignoreDragClick: () => boolean;
}) {
  return (
    <button
      type="button"
      onPointerDown={onPointerDown}
      onClick={() => {
        if (ignoreDragClick()) return;
        onClick();
      }}
      aria-label={actionLabel}
      className={`relative flex cursor-grab touch-none flex-col items-center gap-2 border-2 bg-card p-2.5 text-card-foreground select-none transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground active:cursor-grabbing ${
        stored ? "border-foreground" : "border-border"
      } ${lifting ? "opacity-40" : ""}`}
    >
      <div className="flex w-full items-center justify-between gap-1">
        <span className="text-[0.4375rem] retro text-muted-foreground">
          #{String(pokemon.id).padStart(3, "0")}
        </span>
        {stored ? (
          <span
            data-slot="type-chip"
            className="bg-foreground px-1.5 py-0.5 text-[0.4375rem] font-bold retro text-background"
          >
            Na box
          </span>
        ) : null}
      </div>

      <span className="flex size-14 items-center justify-center border-2 border-dashed border-border bg-background/80 p-1 sm:size-16">
        <Image
          src={pokemon.sprite}
          alt=""
          width={56}
          height={56}
          unoptimized
          loading="lazy"
          draggable={false}
          className="pointer-events-none pixelated size-full object-contain"
        />
      </span>

      <span className="w-full truncate text-center text-[0.5rem] font-bold capitalize retro sm:text-[0.5625rem]">
        {pokemon.name}
      </span>

      <span className="flex w-full flex-wrap justify-center gap-1">
        {pokemon.types.map((type) => {
          const info = TYPE_COLORS[type] ?? {
            bg: "bg-zinc-600",
            text: "text-white",
            label: type,
          };
          return (
            <span
              key={type}
              data-slot="type-chip"
              className={`inline-block px-1.5 py-0.5 text-[0.4375rem] font-bold uppercase retro ${info.bg} ${info.text}`}
            >
              {info.label}
            </span>
          );
        })}
      </span>
    </button>
  );
}
