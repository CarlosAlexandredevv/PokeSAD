'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type UIEvent,
} from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { Power, Search } from 'lucide-react';
import { filterByRegions, type RegionId } from '@/features/pokemon/generations';
import {
  getPokemonById,
  POKEMON_POOL,
  type Pokemon,
} from '@/features/pokemon/pool';
import { TYPE_COLORS } from '@/features/pokemon/types';
import { RegionFilter } from '@/components/region-filter';
import {
  playRetroHopSound,
  playRetroSelectSound,
} from '@/features/audio/sound-effects';

const PAGE = 40;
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
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [regions, setRegions] = useState<RegionId[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [drag, setDrag] = useState<DragCard | null>(null);
  const [dragOver, setDragOver] = useState<DropZone | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pendingRef = useRef<
    (DragCard & { pointerId: number; originX: number; originY: number }) | null
  >(null);
  const dragLive = useRef<DragCard | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<DropZone | null>(null);
  const draggedRef = useRef(false);
  const ownedSetRef = useRef<Set<number>>(new Set());
  const toggleRef = useRef<(id: number) => void>(() => {});

  const scope = isOpen
    ? `${query}|${selectedType ?? ''}|${regions.join(',')}`
    : '';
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
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
    if (event.button !== 0 || busyId !== null) return;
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-2 backdrop-blur-[2px] animate-in fade-in sm:items-center sm:p-6">
      <div className="flex h-full max-h-[860px] w-full max-w-5xl flex-col sm:h-[88vh] sm:max-h-[900px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="box-pc-title"
          className="flex min-h-0 flex-1 flex-col border-4 border-[#4a5c74] bg-[#2a3548] p-2 shadow-[inset_0_2px_0_#6a7e98,8px_8px_0_#0c1018] sm:p-3"
        >
          <div className="mb-2 flex shrink-0 items-center justify-between gap-3 px-1">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2 shrink-0 bg-[#3dff6e] shadow-[0_0_8px_#3dff6e]"
                aria-hidden
              />
              <p className="truncate text-[8px] text-[#d5deea] retro sm:text-[10px]">
                POKÉ PC
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <p className="text-[7px] text-[#8b97a8] retro sm:text-[8px]">
                BOX
              </p>
              <button
                type="button"
                onClick={() => {
                  playRetroSelectSound();
                  onClose();
                }}
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center border-2 border-[#8b97a8] bg-[#1a2230] text-[#d5deea] hover:bg-[#121820] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3dff6e]"
                aria-label="Desligar PC"
              >
                <Power className="size-4" />
              </button>
            </div>
          </div>

          <div className="scanlines relative flex min-h-0 flex-1 flex-col overflow-hidden border-[6px] border-[#070b12] bg-[#0b1d36] shadow-[inset_0_0_36px_rgba(0,0,0,0.65)]">
            <div
              className="pointer-events-none absolute inset-0 z-[11] shadow-[inset_0_0_56px_rgba(0,0,0,0.38)]"
              aria-hidden
            />
            <header className="flex shrink-0 items-center justify-between gap-3 border-b-4 border-[#7eb6ea] px-3 py-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 bg-[#f0c14a]" aria-hidden />
                <h2
                  id="box-pc-title"
                  className="truncate text-[11px] text-[#e8f4ff] retro sm:text-sm"
                >
                  PC
                </h2>
                <span className="border border-[#e8f4ff] px-1.5 text-[8px] text-[#e8f4ff] retro">
                  {boxIds.length}
                </span>
              </div>
            </header>

            <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:grid-cols-2 md:grid-rows-1">
              <section
                data-drop="box"
                className={`flex min-h-0 min-w-0 flex-col border-b-4 border-[#7eb6ea] bg-card text-foreground md:border-b-0 md:border-r-4 ${
                  dragOver === 'box' ? 'ring-2 ring-[#7eb6ea] ring-inset' : ''
                }`}
              >
                <div className="flex shrink-0 items-baseline justify-between gap-2 border-b border-foreground/20 px-3 py-2">
                  <h3 className="text-[10px] retro">Box</h3>
                  <p className="text-[8px] text-muted-foreground retro">
                    Arraste para tirar
                  </p>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto bg-[linear-gradient(rgba(126,182,234,0.18)_1px,transparent_1px),linear-gradient(90deg,rgba(126,182,234,0.18)_1px,transparent_1px)] bg-size-[20px_20px] p-2">
                  {owned.length === 0 ? (
                    <p className="px-2 py-8 text-center text-[10px] leading-relaxed text-muted-foreground retro">
                      A box está vazia. Arraste um Pokémon da pesquisa para
                      guardar.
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
                          lifting={
                            drag?.id === pokemon.id && drag.from === 'box'
                          }
                          onClick={() => void toggle(pokemon.id)}
                          onPointerDown={(event) =>
                            pressSlot(event, pokemon, 'box')
                          }
                          ignoreDragClick={ignoreDragClick}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section
                data-drop="search"
                className={`flex min-h-0 min-w-0 flex-col bg-card text-foreground ${
                  dragOver === 'search'
                    ? 'ring-2 ring-[#7eb6ea] ring-inset'
                    : ''
                }`}
              >
                <div className="flex shrink-0 items-baseline justify-between gap-2 border-b border-foreground/20 px-3 py-2">
                  <h3 className="text-[10px] retro">Pesquisar</h3>
                  <p className="text-[8px] text-muted-foreground retro">
                    Arraste para guardar
                  </p>
                </div>
                <div
                  ref={listRef}
                  onScroll={loadMore}
                  className="min-h-0 flex-1 overflow-y-auto"
                >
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
                          onClick={() => setQuery('')}
                          className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[8px] text-muted-foreground retro hover:text-foreground"
                        >
                          Limpar
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 px-3">
                    <div className="flex flex-wrap items-center gap-1.5 text-[8px] sm:text-[9px] retro">
                      <span className="shrink-0 text-muted-foreground">
                        Tipo
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          playRetroSelectSound();
                          setSelectedType(null);
                        }}
                        className={`shrink-0 cursor-pointer border-2 px-2 py-1 uppercase ${
                          selectedType === null
                            ? 'border-foreground bg-foreground font-bold text-background'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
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
                            setSelectedType(
                              selectedType === typeKey ? null : typeKey,
                            );
                          }}
                          className={`shrink-0 cursor-pointer border-2 px-2 py-1 uppercase ${
                            selectedType === typeKey
                              ? `${cfg.bg} ${cfg.text} ${cfg.border} font-bold`
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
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
                              lifting={
                                drag?.id === pokemon.id &&
                                drag.from === 'search'
                              }
                              onClick={() => void toggle(pokemon.id)}
                              onPointerDown={(event) =>
                                pressSlot(event, pokemon, 'search')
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

          <div
            className="mt-2 flex shrink-0 justify-center gap-1 px-1"
            aria-hidden
          >
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} className="size-1.5 bg-[#141b28]" />
            ))}
          </div>
        </div>
        <div
          className="mx-auto hidden h-3 w-20 shrink-0 border-x-4 border-[#4a5c74] bg-[#2a3548] sm:block"
          aria-hidden
        />
        <div
          className="mx-auto hidden h-3 w-40 shrink-0 border-x-4 border-b-4 border-[#4a5c74] bg-[#2a3548] sm:block"
          aria-hidden
        />
      </div>
      {drag
        ? createPortal(
            <div
              ref={ghostRef}
              className="pointer-events-none fixed z-[80] flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 border-2 border-foreground bg-background p-1.5 text-foreground shadow-[4px_4px_0_#0c1018]"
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
              <span className="w-full truncate text-center text-[8px] capitalize retro">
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
  busy,
  disabled,
  lifting = false,
  actionLabel,
  onClick,
  onPointerDown,
  ignoreDragClick,
}: {
  pokemon: Pokemon;
  stored?: boolean;
  busy: boolean;
  disabled: boolean;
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
      disabled={disabled}
      aria-label={actionLabel}
      className={`relative flex cursor-grab touch-none flex-col items-center gap-1 border-2 bg-background p-1.5 text-foreground select-none hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground active:cursor-grabbing disabled:cursor-wait ${
        stored ? 'border-foreground' : 'border-foreground/35'
      } ${busy || lifting ? 'opacity-40' : ''}`}
    >
      {stored ? (
        <span className="absolute top-1 right-1 bg-foreground px-1 text-[7px] text-background retro">
          Na box
        </span>
      ) : null}
      <span className="w-full text-left text-[7px] text-muted-foreground retro">
        #{String(pokemon.id).padStart(3, '0')}
      </span>
      <span className="flex size-12 items-center justify-center sm:size-14">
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
      <span className="w-full truncate text-center text-[8px] capitalize retro sm:text-[9px]">
        {pokemon.name}
      </span>
      <span className="flex w-full flex-wrap justify-center gap-1">
        {pokemon.types.map((type) => {
          const info = TYPE_COLORS[type] ?? {
            bg: 'bg-zinc-600',
            text: 'text-white',
            label: type,
          };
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
