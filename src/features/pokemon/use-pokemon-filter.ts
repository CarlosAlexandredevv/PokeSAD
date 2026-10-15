"use client";

import { useMemo, useState, useRef, useLayoutEffect, type UIEvent } from "react";
import { POKEMON_POOL, type Pokemon } from "./pool";
import { filterPokemon } from "./filter";
import type { RegionId } from "./generations";

export const DEFAULT_POKEMON_PAGE_SIZE = 40;

export type UsePokemonFilterOptions = {
  pool?: readonly Pokemon[];
  isOpen?: boolean;
  pageSize?: number;
};

export function usePokemonFilter({
  pool = POKEMON_POOL,
  isOpen = true,
  pageSize = DEFAULT_POKEMON_PAGE_SIZE,
}: UsePokemonFilterOptions = {}) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [regions, setRegions] = useState<RegionId[]>([]);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const listRef = useRef<HTMLDivElement>(null);

  const scope = isOpen ? `${query}|${selectedType ?? ""}|${regions.join(",")}` : "";
  const [scopeKey, setScopeKey] = useState(scope);
  if (scopeKey !== scope) {
    setScopeKey(scope);
    setVisibleCount(pageSize);
  }

  const filtered = useMemo(() => {
    return filterPokemon(pool, { query, selectedType, regions });
  }, [pool, query, selectedType, regions]);

  const shown = filtered.slice(0, visibleCount);

  useLayoutEffect(() => {
    listRef.current?.scrollTo(0, 0);
  }, [scope]);

  function loadMore(event: UIEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (visibleCount >= filtered.length) return;
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 240) return;
    setVisibleCount((count) => Math.min(count + pageSize, filtered.length));
  }

  function reset() {
    setQuery("");
    setSelectedType(null);
    setRegions([]);
    setVisibleCount(pageSize);
  }

  return {
    query,
    setQuery,
    selectedType,
    setSelectedType,
    regions,
    setRegions,
    visibleCount,
    setVisibleCount,
    listRef,
    filtered,
    shown,
    loadMore,
    reset,
    scope,
  };
}
