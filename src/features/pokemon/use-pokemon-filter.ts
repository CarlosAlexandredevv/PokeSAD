"use client";

import { useMemo, useState, useRef, useLayoutEffect, type UIEvent } from "react";
import { POKEMON_POOL, type Pokemon } from "./pool";
import { filterPokemon } from "./filter";
import type { RegionId } from "./generations";
import { useNoEvolutionPreference } from "./use-no-evolution";

export const DEFAULT_POKEMON_PAGE_SIZE = 40;

export type UsePokemonFilterOptions = {
  pool?: readonly Pokemon[];
  isOpen?: boolean;
  pageSize?: number;
  onlyIds?: readonly number[];
  extraScope?: string;
};

export function usePokemonFilter({
  pool = POKEMON_POOL,
  isOpen = true,
  pageSize = DEFAULT_POKEMON_PAGE_SIZE,
  onlyIds,
  extraScope = "",
}: UsePokemonFilterOptions = {}) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [regions, setRegions] = useState<RegionId[]>([]);
  const { withoutEvolutions, setWithoutEvolutions, toggleWithoutEvolutions } =
    useNoEvolutionPreference();
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const listRef = useRef<HTMLDivElement>(null);

  const scope = isOpen
    ? `${query}|${selectedType ?? ""}|${regions.join(",")}|${withoutEvolutions ? "1" : "0"}|${extraScope}`
    : "";
  const [scopeKey, setScopeKey] = useState(scope);
  if (scopeKey !== scope) {
    setScopeKey(scope);
    setVisibleCount(pageSize);
  }

  const filtered = useMemo(() => {
    return filterPokemon(pool, {
      query,
      selectedType,
      regions,
      ids: onlyIds,
      withoutEvolutions,
    });
  }, [pool, query, selectedType, regions, onlyIds, withoutEvolutions]);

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
    withoutEvolutions,
    setWithoutEvolutions,
    toggleWithoutEvolutions,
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
