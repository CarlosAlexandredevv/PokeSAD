'use client';

import { useModalFocus } from '@/hooks/use-modal-focus';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import Image from '@/components/accessible-image';
import { ChevronLeft, ChevronRight, Power, Search } from 'lucide-react';
import { getPokemonById, type Pokemon } from '@/features/pokemon/pool';
import { TYPE_COLORS } from '@/features/pokemon/types';
import { RegionFilter } from '@/components/region-filter';
import { TypeChip } from '@/components/ui/8bit/type-chip';
import { Button } from '@/components/ui/8bit/button';
import { playRetroHopSound, playRetroSelectSound } from '@/features/audio/sound-effects';
import { usePokemonFilter, DEFAULT_POKEMON_PAGE_SIZE } from '@/features/pokemon/use-pokemon-filter';

const PAGE = DEFAULT_POKEMON_PAGE_SIZE;
const BOX_SLOTS_PER_PAGE = 30;
const DRAG_THRESHOLD = 6;

type DropZone = 'box' | 'search';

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
  const [boxPage, setBoxPage] = useState(0);
  const {
    query,
    setQuery,
    selectedType,
    setSelectedType,
    regions,
    setRegions,
    withoutEvolutions,
    toggleWithoutEvolutions,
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

  const totalBoxes = Math.max(1, Math.ceil(owned.length / BOX_SLOTS_PER_PAGE));
  const safeBoxPage = Math.min(boxPage, totalBoxes - 1);
  const boxOffset = safeBoxPage * BOX_SLOTS_PER_PAGE;

  const ownedSet = useMemo(() => new Set(boxIds), [boxIds]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
        ?.closest('[data-drop]')
        ?.getAttribute('data-drop');
      return zone === 'box' || zone === 'search' ? zone : null;
    }

    function move(event: PointerEvent) {
      const pending = pendingRef.current;
      if (!pending || event.pointerId !== pending.pointerId) return;
      const dx = event.clientX - pending.originX;
      const dy = event.clientY - pending.originY;
      if (
        !dragLive.current &&
        dx * dx + dy * dy < DRAG_THRESHOLD * DRAG_THRESHOLD
      )
        return;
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
        document.body.style.cursor = 'grabbing';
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
      document.body.style.cursor = '';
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
      if (zone === 'box' && !stored) void toggleRef.current(pending.id);
      if (zone === 'search' && stored) void toggleRef.current(pending.id);
    }

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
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
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden bg-v3-ink/85 p-2 sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="box-pc-title"
        data-slot="v3-panel"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-none border-4 border-v3-blue bg-v3-night text-v3-cream"
      >
        {/* Header escuro */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b-4 border-v3-ink bg-v3-night-2 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <span
              aria-hidden="true"
              className="size-3.5 shrink-0 border-2 border-v3-ink bg-v3-green"
            />
            <h2
              id="box-pc-title"
              className="v3-title-panel text-[min(1.125rem,5.5vw)] text-v3-cream sm:text-[min(1.25rem,5.5vw)]"
            >
              POKÉ PC
            </h2>
            <span className="v3-font-pixel rounded-none border-2 border-v3-ink bg-v3-gold px-2.5 py-0.5 text-[0.8125rem] font-bold uppercase text-v3-ink">
              BOX {boxIds.length}
            </span>
          </div>

          <Button
            type="button"
            v3Tone="cream"
            size="sm"
            onClick={onClose}
            aria-label="Desligar PC"
          >
            <Power className="size-4" aria-hidden="true" />
            <span>FECHAR</span>
          </Button>
        </header>

        {/* Corpo 2 colunas: BOX + PESQUISAR (empilha em telas estreitas ou 200%) */}
        <div className="@container min-h-0 flex-1 overflow-y-auto">
          <div className="grid min-h-full grid-cols-1 @[46rem]:h-full @[46rem]:grid-cols-[minmax(0,0.92fr)_minmax(0,1.25fr)]">
          {/* Coluna Esquerda: BOX (01..30 paginada) */}
          <section
            data-drop="box"
            className={`flex min-h-0 flex-col border-b-4 border-v3-ink bg-v3-night p-4 @[46rem]:border-r-4 @[46rem]:border-b-0 ${
              dragOver === 'box' ? 'ring-2 ring-v3-gold ring-inset' : ''
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="v3-title-panel text-[1.0625rem] text-v3-cream">BOX</h3>
                {totalBoxes > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        playRetroSelectSound();
                        setBoxPage((p) => (p <= 0 ? totalBoxes - 1 : p - 1));
                      }}
                      aria-label="Box anterior"
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-none border-2 border-v3-cream/40 bg-v3-night-2 text-v3-cream hover:border-v3-gold"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <span className="v3-font-mono px-1 text-[0.75rem] tabular-nums text-v3-gold">
                      {safeBoxPage + 1}/{totalBoxes}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playRetroSelectSound();
                        setBoxPage((p) => (p >= totalBoxes - 1 ? 0 : p + 1));
                      }}
                      aria-label="Próxima box"
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-none border-2 border-v3-cream/40 bg-v3-night-2 text-v3-cream hover:border-v3-gold"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <p className="v3-caption text-[0.75rem] text-v3-cream/75">
                Arraste para tirar
              </p>
            </div>

            {owned.length === 0 && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-none border-2 border-v3-ink bg-v3-cream px-3.5 py-2.5 text-v3-ink">
                <p className="v3-caption text-[0.8125rem]">
                  A box está vazia. Arraste um Pokémon da pesquisa para guardar.
                </p>
                <span aria-hidden="true" className="text-[0.875rem] text-v3-ink">
                  ▶
                </span>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,3.5rem),1fr))] gap-2">
                {Array.from({ length: BOX_SLOTS_PER_PAGE }, (_, index) => {
                  const slotNumber = boxOffset + index + 1;
                  const pokemon = owned[boxOffset + index] ?? null;

                  if (!pokemon) {
                    return (
                      <div
                        key={`box-empty-${slotNumber}`}
                        className="flex aspect-square items-center justify-center rounded-none border-2 border-dashed border-v3-cream/20 bg-v3-night-2/50"
                      >
                        <span className="v3-font-mono text-[0.75rem] tabular-nums text-v3-cream/45">
                          {String(slotNumber).padStart(2, '0')}
                        </span>
                      </div>
                    );
                  }

                  const lifting = drag?.id === pokemon.id && drag.from === 'box';

                  return (
                    <button
                      key={pokemon.id}
                      type="button"
                      onPointerDown={(event) => pressSlot(event, pokemon, 'box')}
                      onClick={() => {
                        if (ignoreDragClick()) return;
                        toggle(pokemon.id);
                      }}
                      title={`Tirar ${pokemon.name} da box`}
                      aria-label={`Tirar ${pokemon.name} da box`}
                      className={`relative flex aspect-square cursor-grab touch-none flex-col items-center justify-center rounded-none border-2 border-v3-ink bg-v3-cream p-1 text-v3-ink select-none hover:bg-v3-cream-2 active:cursor-grabbing ${
                        lifting ? 'opacity-40' : ''
                      }`}
                    >
                      <span className="v3-font-mono absolute top-0.5 left-1 text-[0.75rem] leading-none text-v3-ink-2">
                        {String(slotNumber).padStart(2, '0')}
                      </span>
                      <Image
                        src={pokemon.sprite}
                        alt=""
                        width={48}
                        height={48}
                        unoptimized
                        loading="lazy"
                        draggable={false}
                        className="pointer-events-none pixelated size-10 object-contain sm:size-12"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Coluna Direita: PESQUISAR */}
          <section
            data-drop="search"
            className={`flex min-h-0 flex-col bg-v3-night-2 p-4 ${
              dragOver === 'search' ? 'ring-2 ring-v3-gold ring-inset' : ''
            }`}
          >
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 className="v3-title-panel text-[1.0625rem] text-v3-cream">
                PESQUISAR
              </h3>
              <p className="v3-caption text-[0.75rem] text-v3-cream/75">
                Arraste para guardar
              </p>
            </div>

            <div
              ref={listRef}
              onScroll={loadMore}
              className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1"
            >
              {/* Campo BUSCAR */}
              <div>
                <label className="v3-font-pixel mb-1 block text-[0.75rem] font-bold tracking-[0.1em] uppercase text-v3-gold">
                  BUSCAR
                </label>
                <div className="relative flex items-center">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 size-4 text-v3-cream/60"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Nome, número ou tipo"
                    autoFocus
                    className="v3-font-mono h-10 w-full rounded-none border-2 border-v3-cream/50 bg-v3-night pr-16 pl-9 text-[0.875rem] text-v3-cream placeholder:text-v3-cream/50 outline-none focus-visible:border-v3-gold"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="v3-font-pixel absolute right-2.5 cursor-pointer text-[0.75rem] font-bold uppercase text-v3-cream/75 hover:text-v3-gold"
                    >
                      LIMPAR
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Filtros de TIPO */}
              <div>
                <p className="v3-font-pixel mb-1.5 text-[0.75rem] font-bold tracking-[0.08em] uppercase text-v3-cream/80">
                  TIPO
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroSelectSound();
                      setSelectedType(null);
                    }}
                    className={`v3-font-pixel cursor-pointer rounded-none border-2 px-2.5 py-1 text-[0.75rem] font-bold uppercase transition-colors ${
                      selectedType === null
                        ? 'border-v3-ink bg-v3-gold text-v3-ink'
                        : 'border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream'
                    }`}
                  >
                    TODOS
                  </button>
                  {Object.entries(TYPE_COLORS).map(([typeKey, cfg]) => (
                    <button
                      key={typeKey}
                      type="button"
                      onClick={() => {
                        playRetroSelectSound();
                        setSelectedType(
                          selectedType === typeKey ? null : typeKey,
                        );
                      }}
                      className={`v3-font-pixel cursor-pointer rounded-none border-2 px-2 py-1 text-[0.75rem] font-bold uppercase transition-colors ${
                        selectedType === typeKey
                          ? `${cfg.bg} ${cfg.text} border-v3-ink`
                          : 'border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtros de REGIÃO */}
              <RegionFilter
                selected={regions}
                onChange={setRegions}
                surface="night"
              />

              <button
                type="button"
                title="Só a primeira forma. Charmander entra; Charmeleon e Charizard saem."
                aria-pressed={withoutEvolutions}
                onClick={() => {
                  playRetroSelectSound();
                  toggleWithoutEvolutions();
                }}
                className={`v3-font-pixel w-fit cursor-pointer rounded-none border-2 px-2.5 py-1 text-[0.75rem] font-bold uppercase transition-colors ${
                  withoutEvolutions
                    ? 'border-v3-ink bg-v3-gold text-v3-ink'
                    : 'border-v3-cream/25 bg-v3-night text-v3-cream hover:border-v3-cream'
                }`}
              >
                SEM EVOLUÇÕES
              </button>

              {/* Grade 3 colunas de resultados */}
              {filtered.length === 0 ? (
                <p className="v3-body py-10 text-center text-v3-cream/75">
                  Nenhum Pokémon encontrado.
                </p>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-2.5">
                  {shown.map((pokemon) => {
                    const stored = ownedSet.has(pokemon.id);
                    const lifting =
                      drag?.id === pokemon.id && drag.from === 'search';

                    return (
                      <button
                        key={pokemon.id}
                        type="button"
                        onPointerDown={(event) =>
                          pressSlot(event, pokemon, 'search')
                        }
                        onClick={() => {
                          if (ignoreDragClick()) return;
                          toggle(pokemon.id);
                        }}
                        aria-label={
                          stored
                            ? `Tirar ${pokemon.name} da box`
                            : `Guardar ${pokemon.name} na box`
                        }
                        className={`relative flex cursor-grab touch-none flex-col items-center gap-1.5 rounded-none border-2 p-2.5 text-v3-ink select-none transition-colors active:cursor-grabbing ${
                          stored
                            ? 'border-v3-blue bg-v3-blue-soft/95 hover:bg-v3-blue-soft'
                            : 'border-v3-ink bg-v3-cream hover:bg-white'
                        } ${lifting ? 'opacity-40' : ''}`}
                      >
                        <div className="flex w-full flex-wrap items-center justify-between gap-1">
                          <span className="v3-font-mono text-[0.75rem] font-semibold text-v3-ink-2">
                            #{String(pokemon.id).padStart(3, '0')}
                          </span>
                          {stored && (
                            <span className="v3-font-pixel rounded-none border border-v3-ink bg-v3-blue px-1.5 py-0.5 text-[0.75rem] font-bold uppercase text-white">
                              NA BOX
                            </span>
                          )}
                        </div>

                        <div className="flex size-14 items-center justify-center">
                          <Image
                            src={pokemon.sprite}
                            alt=""
                            width={56}
                            height={56}
                            unoptimized
                            loading="lazy"
                            draggable={false}
                            className="pointer-events-none pixelated size-14 object-contain"
                          />
                        </div>

                        <span className="v3-font-pixel w-full text-center text-[0.9375rem] leading-tight font-bold capitalize text-v3-ink [overflow-wrap:anywhere]">
                          {pokemon.name}
                        </span>

                        <div className="flex flex-wrap justify-center gap-1">
                          {pokemon.types.map((type) => (
                            <TypeChip key={type} type={type} />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          </div>
        </div>
      </div>

      {drag
        ? createPortal(
            <div
              ref={ghostRef}
              className="pointer-events-none fixed z-[80] flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-none border-4 border-v3-ink bg-v3-cream p-1.5 text-v3-ink"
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
              <span className="v3-font-pixel w-full truncate text-center text-[0.75rem] font-bold capitalize">
                {drag.name}
              </span>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
